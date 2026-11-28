import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  computeCompletenessScore,
  computePropertyFlags,
} from './src/shared/housingUtils.ts';
import {
  INITIAL_SAMPLE_PROPERTIES,
  SAMPLE_COLLEGES,
  SAMPLE_FACILITIES,
  SAMPLE_REVIEWS,
} from './src/shared/sampleData.ts';
import type {
  ListingStatus,
  MoveInPhoto,
  MoveInRecord,
  PanoramaScene,
  PlatformActivityItem,
  PropertyListing,
  PublicPropertyListing,
  ReviewFeedback,
  UserProfile,
  UserRole,
} from './src/shared/types.ts';

interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface DataStore {
  users: StoredUser[];
  properties: PropertyListing[];
  reviews: ReviewFeedback[];
  moveInRecords: MoveInRecord[];
  savedByUser: Record<string, string[]>;
  recentlyViewedByUser: Record<string, string[]>;
  activities: PlatformActivityItem[];
  adminCredentialHash: string | null;
}

interface AuthSessionPayload {
  userId: string;
  role: UserRole;
  name: string;
  email: string;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: AuthSessionPayload;
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'rentdirect-store.json');
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function signToken(payload: AuthSessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): AuthSessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as AuthSessionPayload;
    if (!parsed.userId || !parsed.role || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function recomputeAllProperties(properties: PropertyListing[]): PropertyListing[] {
  return properties.map((prop) => {
    const completeness = computeCompletenessScore(prop);
    const updatedProp = {
      ...prop,
      informationCompleteness: completeness,
    };
    return {
      ...updatedProp,
      flags: computePropertyFlags(updatedProp, properties),
    };
  });
}

function createInitialStore(): DataStore {
  const properties = recomputeAllProperties(INITIAL_SAMPLE_PROPERTIES);
  return {
    users: [],
    properties,
    reviews: [...SAMPLE_REVIEWS],
    moveInRecords: [],
    savedByUser: {},
    recentlyViewedByUser: {},
    activities: [
      {
        id: 'act-init-1',
        action: 'Seeded illustrative sample listings',
        actor: 'System Setup',
        target: `${properties.length} sample listings`,
        timestamp: new Date().toISOString(),
      },
    ],
    adminCredentialHash: null,
  };
}

function loadStore(): DataStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const initial = createInitialStore();
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as DataStore;
    parsed.properties = recomputeAllProperties(parsed.properties || []);
    return {
      users: parsed.users || [],
      properties: parsed.properties,
      reviews: parsed.reviews || [...SAMPLE_REVIEWS],
      moveInRecords: parsed.moveInRecords || [],
      savedByUser: parsed.savedByUser || {},
      recentlyViewedByUser: parsed.recentlyViewedByUser || {},
      activities: parsed.activities || [],
      adminCredentialHash: parsed.adminCredentialHash ?? null,
    };
  } catch {
    const fallback = createInitialStore();
    return fallback;
  }
}

let store: DataStore = loadStore();

function saveStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function addActivity(action: string, actor: string, target: string): void {
  store.activities.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    action,
    actor,
    target,
    timestamp: new Date().toISOString(),
  });
  if (store.activities.length > 50) {
    store.activities = store.activities.slice(0, 50);
  }
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6) return 'Sign in to view';
  return `+91 ${digits.slice(-10, -8)}*** **${digits.slice(-3)}`;
}

function maskEmail(email: string): string {
  const [userPart, domain] = email.split('@');
  if (!userPart || !domain) return 'Sign in to view';
  return `${userPart.slice(0, 2)}***@${domain}`;
}

function toPublicListing(
  listing: PropertyListing,
  viewer: AuthSessionPayload | undefined,
): PublicPropertyListing {
  const canSeeContact = Boolean(viewer);
  return {
    ...listing,
    ownerPhone: canSeeContact ? listing.ownerPhone : maskPhone(listing.ownerPhone),
    ownerEmail: canSeeContact ? listing.ownerEmail : maskEmail(listing.ownerEmail),
    contactAccess: canSeeContact ? 'full' : 'masked',
  };
}

function sanitizeImageUrl(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/src/assets/images/')) return trimmed;
  if (trimmed.startsWith('data:image/jpeg;base64,') || trimmed.startsWith('data:image/png;base64,') || trimmed.startsWith('data:image/webp;base64,')) {
    if (trimmed.length <= 2_800_000) return trimmed;
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function extractAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const verified = verifyToken(token);
    if (verified) {
      req.authUser = verified;
    }
  }
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }
  next();
}

function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.authUser.role)) {
      res.status(403).json({ error: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
}

function safeEqualSecret(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '8mb' }));
  app.use(extractAuth);

  // Reference endpoints (colleges & sample POIs)
  app.get('/api/reference', (_req, res) => {
    res.json({
      colleges: SAMPLE_COLLEGES,
      facilities: SAMPLE_FACILITIES,
    });
  });

  // Auth routes
  app.get('/api/auth/me', (req: AuthenticatedRequest, res) => {
    if (!req.authUser) {
      res.json({ user: null });
      return;
    }
    const stored = store.users.find((u) => u.userId === req.authUser?.userId);
    const profile: UserProfile = stored
      ? {
          userId: stored.userId,
          name: stored.name,
          email: stored.email,
          role: stored.role,
          phoneNumber: stored.phoneNumber,
          college: stored.college,
          isDemoAccount: false,
          createdAt: stored.createdAt,
        }
      : {
          userId: req.authUser.userId,
          name: req.authUser.name,
          email: req.authUser.email,
          role: req.authUser.role,
          phoneNumber:
            req.authUser.role === 'owner' ? '+91 98110 44210' : '+91 98765 00000',
          college:
            req.authUser.role === 'student'
              ? 'KCC Institute of Technology & Management'
              : undefined,
          isDemoAccount: req.authUser.userId.startsWith('demo-'),
          createdAt: new Date().toISOString(),
        };
    res.json({ user: profile });
  });

  app.post('/api/auth/register', (req, res) => {
    const { name, email, password, role, phoneNumber, college } = req.body ?? {};
    if (
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== 'string' ||
      password.length < 8
    ) {
      res.status(400).json({
        error: 'Provide a valid name, email address, and password (minimum 8 characters).',
      });
      return;
    }

    const safeRole: UserRole = role === 'owner' ? 'owner' : 'student';
    const normalizedEmail = email.trim().toLowerCase();

    if (store.users.some((u) => u.email === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const newUser: StoredUser = {
      userId: `usr-${crypto.randomUUID().slice(0, 10)}`,
      name: name.trim(),
      email: normalizedEmail,
      role: safeRole,
      phoneNumber: typeof phoneNumber === 'string' ? phoneNumber.trim() : '',
      college: typeof college === 'string' ? college.trim() : undefined,
      isDemoAccount: false,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    store.users.push(newUser);
    addActivity('Registered new account', newUser.name, `${safeRole} account`);
    saveStore();

    const token = signToken({
      userId: newUser.userId,
      role: newUser.role,
      name: newUser.name,
      email: newUser.email,
      exp: Date.now() + TOKEN_TTL_MS,
    });

    const { passwordHash: _ph, ...publicProfile } = newUser;
    res.status(201).json({ token, user: publicProfile });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    const user = store.users.find((u) => u.email === normalizedEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken({
      userId: user.userId,
      role: user.role,
      name: user.name,
      email: user.email,
      exp: Date.now() + TOKEN_TTL_MS,
    });
    const { passwordHash: _ph, ...publicProfile } = user;
    res.json({ token, user: publicProfile });
  });

  // Development / Demo mode quick-switch for Student and Owner roles
  app.post('/api/auth/demo-login', (req, res) => {
    const { role } = req.body ?? {};
    if (role !== 'student' && role !== 'owner') {
      res.status(400).json({ error: 'Demo mode supports student or owner preview roles only.' });
      return;
    }
    const demoUser: UserProfile =
      role === 'owner'
        ? {
            userId: 'demo-owner-1',
            name: 'Rajeshwar Sharma (Demo Owner)',
            email: 'owner.demo@rentdirect.local',
            role: 'owner',
            phoneNumber: '+91 98110 44210',
            isDemoAccount: true,
            createdAt: '2026-10-01T09:00:00.000Z',
          }
        : {
            userId: 'demo-student-1',
            name: 'Aarav Kulkarni (Demo Student)',
            email: 'student.demo@rentdirect.local',
            role: 'student',
            phoneNumber: '+91 98765 43210',
            college: 'KCC Institute of Technology & Management',
            isDemoAccount: true,
            createdAt: '2026-10-01T09:00:00.000Z',
          };

    const token = signToken({
      userId: demoUser.userId,
      role: demoUser.role,
      name: demoUser.name,
      email: demoUser.email,
      exp: Date.now() + TOKEN_TTL_MS,
    });
    res.json({ token, user: demoUser });
  });

  // Admin status, first-run bootstrap claim, and passcode login
  app.get('/api/admin/status', (_req, res) => {
    const hasEnvPasscode = Boolean(
      process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0,
    );
    res.json({
      hasEnvPasscode,
      isClaimed: Boolean(store.adminCredentialHash),
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      res.status(403).json({
        error: 'Admin passcode is managed via server environment configuration.',
      });
      return;
    }
    if (store.adminCredentialHash) {
      res.status(403).json({
        error: 'Admin access has already been claimed. Please sign in with your passcode.',
      });
      return;
    }
    const { passcode } = req.body ?? {};
    if (typeof passcode !== 'string' || passcode.trim().length < 8) {
      res.status(400).json({
        error: 'Choose an admin passcode of at least 8 characters.',
      });
      return;
    }
    store.adminCredentialHash = hashPassword(passcode.trim());
    addActivity('Claimed initial admin credential', 'Admin Setup', 'Platform Governance');
    saveStore();

    const adminUser: UserProfile = {
      userId: 'admin-reviewer-1',
      name: 'RentDirect Moderator',
      email: 'moderator@rentdirect.local',
      role: 'admin',
      phoneNumber: '',
      isDemoAccount: false,
      createdAt: new Date().toISOString(),
    };
    const token = signToken({
      userId: adminUser.userId,
      role: 'admin',
      name: adminUser.name,
      email: adminUser.email,
      exp: Date.now() + TOKEN_TTL_MS,
    });
    res.status(201).json({ token, user: adminUser });
  });

  app.post('/api/admin/login', (req, res) => {
    const { passcode } = req.body ?? {};
    if (typeof passcode !== 'string' || passcode.length === 0) {
      res.status(400).json({ error: 'Admin passcode is required.' });
      return;
    }
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    let valid = false;
    if (envPasscode) {
      valid = safeEqualSecret(passcode.trim(), envPasscode);
    } else if (store.adminCredentialHash) {
      valid = verifyPassword(passcode.trim(), store.adminCredentialHash);
    }
    if (!valid) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }

    const adminUser: UserProfile = {
      userId: 'admin-reviewer-1',
      name: 'RentDirect Moderator',
      email: 'moderator@rentdirect.local',
      role: 'admin',
      phoneNumber: '',
      isDemoAccount: false,
      createdAt: new Date().toISOString(),
    };
    const token = signToken({
      userId: adminUser.userId,
      role: 'admin',
      name: adminUser.name,
      email: adminUser.email,
      exp: Date.now() + TOKEN_TTL_MS,
    });
    res.json({ token, user: adminUser });
  });

  // Properties endpoints
  app.get('/api/properties', (req: AuthenticatedRequest, res) => {
    const viewer = req.authUser;
    const includeAll = req.query.scope === 'all' && viewer?.role === 'admin';
    const visible = store.properties.filter((p) => {
      if (includeAll) return true;
      if (p.listingStatus === 'approved') return true;
      if (viewer && p.ownerId === viewer.userId) return true;
      if (viewer?.role === 'admin') return true;
      return false;
    });
    res.json({
      properties: visible.map((p) => toPublicListing(p, viewer)),
    });
  });

  app.get('/api/properties/:id', (req: AuthenticatedRequest, res) => {
    const prop = store.properties.find((p) => p.propertyId === req.params.id);
    if (!prop) {
      res.status(404).json({ error: 'Property listing not found.' });
      return;
    }
    const viewer = req.authUser;
    if (
      prop.listingStatus !== 'approved' &&
      viewer?.role !== 'admin' &&
      viewer?.userId !== prop.ownerId
    ) {
      res.status(403).json({ error: 'This listing is currently under review.' });
      return;
    }
    const reviews = store.reviews.filter((r) => r.propertyId === prop.propertyId);
    res.json({
      property: toPublicListing(prop, viewer),
      reviews,
    });
  });

  app.post(
    '/api/properties',
    requireRole('owner', 'admin'),
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const body = req.body ?? {};
      if (
        typeof body.propertyName !== 'string' ||
        body.propertyName.trim().length < 3 ||
        typeof body.city !== 'string' ||
        body.city.trim().length < 2 ||
        typeof body.locality !== 'string' ||
        body.locality.trim().length < 2
      ) {
        res.status(400).json({
          error: 'Property name, city, and locality are required.',
        });
        return;
      }

      const rawImages: unknown[] = Array.isArray(body.propertyImages)
        ? body.propertyImages
        : [];
      const sanitizedImages = rawImages
        .map(sanitizeImageUrl)
        .filter((u): u is string => Boolean(u))
        .slice(0, 6);

      const rawPanos: unknown[] = Array.isArray(body.panoramaImages)
        ? body.panoramaImages
        : [];
      const sanitizedPanos = rawPanos
        .map((p: unknown, idx: number) => {
          if (!p || typeof p !== 'object') return null;
          const rec = p as Record<string, unknown>;
          const img = sanitizeImageUrl(rec.imageUrl);
          if (!img) return null;
          return {
            id: `pano-${crypto.randomUUID().slice(0, 6)}-${idx}`,
            title:
              typeof rec.title === 'string' && rec.title.trim()
                ? rec.title.trim()
                : `Scene ${idx + 1}`,
            imageUrl: img,
            isSampleDemo: Boolean(rec.isSampleDemo),
          };
        })
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .slice(0, 4);

      const parseNum = (v: unknown): number | null => {
        if (v === null || v === undefined || v === '') return null;
        const n = Number(v);
        return Number.isFinite(n) && n >= 0 ? n : null;
      };

      const parseCoord = (v: unknown): number | null => {
        if (v === null || v === undefined || v === '') return null;
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
      };

      const parseConfidence = (
        v: unknown,
        amount: number | null,
      ): 'confirmed' | 'estimated' | 'not_provided' => {
        if (amount === null) return 'not_provided';
        if (v === 'confirmed' || v === 'estimated' || v === 'not_provided') return v;
        return 'estimated';
      };

      const rentAmt = parseNum(body.monthlyRent?.amount);
      const depAmt = parseNum(body.securityDeposit?.amount);
      const elecAmt = parseNum(body.electricityCharges?.amount);
      const maintAmt = parseNum(body.maintenanceCharges?.amount);
      const foodAmt = parseNum(body.foodCharges?.amount);
      const netAmt = parseNum(body.internetCharges?.amount);

      const now = new Date().toISOString();
      const newProperty: PropertyListing = {
        propertyId: `pg-${crypto.randomUUID().slice(0, 8)}`,
        ownerId: user.userId,
        ownerName:
          typeof body.ownerName === 'string' && body.ownerName.trim()
            ? body.ownerName.trim()
            : user.name,
        ownerPhone:
          typeof body.ownerPhone === 'string' ? body.ownerPhone.trim() : '',
        ownerEmail:
          typeof body.ownerEmail === 'string' && body.ownerEmail.trim()
            ? body.ownerEmail.trim()
            : user.email,
        propertyName: body.propertyName.trim(),
        description:
          typeof body.description === 'string' ? body.description.trim() : '',
        city: body.city.trim(),
        locality: body.locality.trim(),
        address: typeof body.address === 'string' ? body.address.trim() : '',
        latitude: parseCoord(body.latitude),
        longitude: parseCoord(body.longitude),
        monthlyRent: {
          amount: rentAmt,
          confidence: parseConfidence(body.monthlyRent?.confidence, rentAmt),
          note: typeof body.monthlyRent?.note === 'string' ? body.monthlyRent.note.trim() : undefined,
        },
        securityDeposit: {
          amount: depAmt,
          confidence: parseConfidence(body.securityDeposit?.confidence, depAmt),
          note: typeof body.securityDeposit?.note === 'string' ? body.securityDeposit.note.trim() : undefined,
        },
        electricityCharges: {
          amount: elecAmt,
          confidence: parseConfidence(body.electricityCharges?.confidence, elecAmt),
          note: typeof body.electricityCharges?.note === 'string' ? body.electricityCharges.note.trim() : undefined,
        },
        maintenanceCharges: {
          amount: maintAmt,
          confidence: parseConfidence(body.maintenanceCharges?.confidence, maintAmt),
        },
        foodCharges: {
          amount: foodAmt,
          confidence: parseConfidence(body.foodCharges?.confidence, foodAmt),
        },
        internetCharges: {
          amount: netAmt,
          confidence: parseConfidence(body.internetCharges?.confidence, netAmt),
        },
        foodAvailability: body.foodAvailability || 'Optional Meal Plan',
        roomType: body.roomType || 'Twin Sharing',
        genderPreference: body.genderPreference || 'Co-ed',
        amenities: Array.isArray(body.amenities)
          ? body.amenities.filter((a: unknown): a is string => typeof a === 'string').slice(0, 15)
          : [],
        rules: Array.isArray(body.rules)
          ? body.rules.filter((r: unknown): r is string => typeof r === 'string' && r.trim().length > 0).slice(0, 10)
          : [],
        propertyImages: sanitizedImages,
        panoramaImages: sanitizedPanos,
        listingStatus: user.role === 'admin' ? 'approved' : 'pending_review',
        informationCompleteness: 0,
        flags: [],
        isSampleDemo: false,
        createdAt: now,
        updatedAt: now,
      };

      store.properties.unshift(newProperty);
      store.properties = recomputeAllProperties(store.properties);
      const saved = store.properties.find(
        (p) => p.propertyId === newProperty.propertyId,
      )!;
      addActivity('Submitted new property listing', user.name, saved.propertyName);
      saveStore();

      res.status(201).json({ property: toPublicListing(saved, user) });
    },
  );

  app.put(
    '/api/properties/:id',
    requireRole('owner', 'admin'),
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const idx = store.properties.findIndex(
        (p) => p.propertyId === req.params.id,
      );
      if (idx === -1) {
        res.status(404).json({ error: 'Property listing not found.' });
        return;
      }
      const existing = store.properties[idx];
      if (existing.ownerId !== user.userId && user.role !== 'admin') {
        res.status(403).json({ error: 'You can only edit your own listings.' });
        return;
      }

      const body = req.body ?? {};
      const updated: PropertyListing = {
        ...existing,
        propertyName:
          typeof body.propertyName === 'string' && body.propertyName.trim().length >= 3
            ? body.propertyName.trim()
            : existing.propertyName,
        description:
          typeof body.description === 'string'
            ? body.description.trim()
            : existing.description,
        city: typeof body.city === 'string' && body.city.trim() ? body.city.trim() : existing.city,
        locality:
          typeof body.locality === 'string' && body.locality.trim()
            ? body.locality.trim()
            : existing.locality,
        address:
          typeof body.address === 'string' ? body.address.trim() : existing.address,
        ownerPhone:
          typeof body.ownerPhone === 'string'
            ? body.ownerPhone.trim()
            : existing.ownerPhone,
        latitude:
          body.latitude !== undefined
            ? Number.isFinite(Number(body.latitude)) && body.latitude !== '' && body.latitude !== null
              ? Number(body.latitude)
              : null
            : existing.latitude,
        longitude:
          body.longitude !== undefined
            ? Number.isFinite(Number(body.longitude)) && body.longitude !== '' && body.longitude !== null
              ? Number(body.longitude)
              : null
            : existing.longitude,
        monthlyRent: body.monthlyRent ?? existing.monthlyRent,
        securityDeposit: body.securityDeposit ?? existing.securityDeposit,
        electricityCharges: body.electricityCharges ?? existing.electricityCharges,
        maintenanceCharges: body.maintenanceCharges ?? existing.maintenanceCharges,
        foodCharges: body.foodCharges ?? existing.foodCharges,
        internetCharges: body.internetCharges ?? existing.internetCharges,
        foodAvailability: body.foodAvailability ?? existing.foodAvailability,
        roomType: body.roomType ?? existing.roomType,
        genderPreference: body.genderPreference ?? existing.genderPreference,
        amenities: Array.isArray(body.amenities)
          ? body.amenities.filter((a: unknown): a is string => typeof a === 'string')
          : existing.amenities,
        rules: Array.isArray(body.rules)
          ? body.rules.filter((r: unknown): r is string => typeof r === 'string')
          : existing.rules,
        propertyImages: Array.isArray(body.propertyImages)
          ? body.propertyImages
              .map(sanitizeImageUrl)
              .filter((u: string | null): u is string => Boolean(u))
          : existing.propertyImages,
        panoramaImages: Array.isArray(body.panoramaImages)
          ? body.panoramaImages
              .map((p: unknown, pIdx: number) => {
                if (!p || typeof p !== 'object') return null;
                const rec = p as Record<string, unknown>;
                const img = sanitizeImageUrl(rec.imageUrl);
                if (!img) return null;
                return {
                  id: typeof rec.id === 'string' ? rec.id : `pano-${pIdx}`,
                  title:
                    typeof rec.title === 'string' && rec.title.trim()
                      ? rec.title.trim()
                      : `Scene ${pIdx + 1}`,
                  imageUrl: img,
                  isSampleDemo: Boolean(rec.isSampleDemo),
                };
              })
              .filter((p: PanoramaScene | null): p is PanoramaScene => Boolean(p))
          : existing.panoramaImages,
        updatedAt: new Date().toISOString(),
      };

      store.properties[idx] = updated;
      store.properties = recomputeAllProperties(store.properties);
      const finalProp = store.properties.find(
        (p) => p.propertyId === existing.propertyId,
      )!;
      addActivity('Updated property details', user.name, finalProp.propertyName);
      saveStore();
      res.json({ property: toPublicListing(finalProp, user) });
    },
  );

  app.delete(
    '/api/properties/:id',
    requireRole('owner', 'admin'),
    (req: AuthenticatedRequest, res) => {
      const user = req.authUser!;
      const prop = store.properties.find((p) => p.propertyId === req.params.id);
      if (!prop) {
        res.status(404).json({ error: 'Property listing not found.' });
        return;
      }
      if (prop.ownerId !== user.userId && user.role !== 'admin') {
        res.status(403).json({ error: 'You can only delete your own listings.' });
        return;
      }
      store.properties = store.properties.filter(
        (p) => p.propertyId !== req.params.id,
      );
      store.properties = recomputeAllProperties(store.properties);
      addActivity('Removed property listing', user.name, prop.propertyName);
      saveStore();
      res.json({ deleted: true });
    },
  );

  // Student reviews
  app.post('/api/properties/:id/reviews', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const prop = store.properties.find((p) => p.propertyId === req.params.id);
    if (!prop) {
      res.status(404).json({ error: 'Property listing not found.' });
      return;
    }
    const { rating, comment, stayDuration } = req.body ?? {};
    const numRating = Number(rating);
    if (
      !Number.isFinite(numRating) ||
      numRating < 1 ||
      numRating > 5 ||
      typeof comment !== 'string' ||
      comment.trim().length < 5
    ) {
      res.status(400).json({ error: 'Provide a rating (1-5) and feedback comment.' });
      return;
    }
    const newReview: ReviewFeedback = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      propertyId: prop.propertyId,
      authorName: user.name,
      rating: Math.round(numRating * 10) / 10,
      comment: comment.trim(),
      stayDuration: typeof stayDuration === 'string' && stayDuration.trim() ? stayDuration.trim() : 'Current Student',
      isSampleDemo: false,
      createdAt: new Date().toISOString(),
    };
    store.reviews.unshift(newReview);
    addActivity('Submitted property feedback', user.name, prop.propertyName);
    saveStore();
    res.status(201).json({ review: newReview });
  });

  // Student state (saved & recently viewed)
  app.get('/api/student/state', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.userId;
    res.json({
      savedIds: store.savedByUser[userId] || [],
      recentlyViewedIds: store.recentlyViewedByUser[userId] || [],
    });
  });

  app.post('/api/student/saved/:propertyId', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.userId;
    const propId = String(req.params.propertyId);
    const current = new Set(store.savedByUser[userId] || []);
    let saved = false;
    if (current.has(propId)) {
      current.delete(propId);
      saved = false;
    } else {
      current.add(propId);
      saved = true;
    }
    store.savedByUser[userId] = Array.from(current);
    saveStore();
    res.json({ saved, savedIds: store.savedByUser[userId] });
  });

  app.post('/api/student/viewed/:propertyId', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.userId;
    const propId = String(req.params.propertyId);
    const list = (store.recentlyViewedByUser[userId] || []).filter((id) => id !== propId);
    list.unshift(propId);
    store.recentlyViewedByUser[userId] = list.slice(0, 8);
    saveStore();
    res.json({ recentlyViewedIds: store.recentlyViewedByUser[userId] });
  });

  // Move-in Documentation routes
  app.get('/api/move-in', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const records = store.moveInRecords.filter((r) => r.studentId === user.userId);
    res.json({ records });
  });

  app.post('/api/move-in', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const body = req.body ?? {};
    if (
      typeof body.propertyName !== 'string' ||
      body.propertyName.trim().length < 2 ||
      typeof body.moveInDate !== 'string' ||
      !body.moveInDate.trim()
    ) {
      res.status(400).json({ error: 'Property name and move-in date are required.' });
      return;
    }

    const photosRaw: unknown[] = Array.isArray(body.photographs) ? body.photographs : [];
    const safePhotos: MoveInPhoto[] = photosRaw
      .map((p: unknown, idx: number) => {
        if (!p || typeof p !== 'object') return null;
        const rec = p as Record<string, unknown>;
        const dataUrl = sanitizeImageUrl(rec.dataUrl);
        if (!dataUrl) return null;
        return {
          id: `photo-${idx}-${crypto.randomUUID().slice(0, 5)}`,
          name: typeof rec.name === 'string' ? rec.name.slice(0, 80) : `Room photo ${idx + 1}`,
          dataUrl,
        };
      })
      .filter((p): p is MoveInPhoto => Boolean(p))
      .slice(0, 4);

    const record: MoveInRecord = {
      recordId: `rec-${crypto.randomUUID().slice(0, 8)}`,
      studentId: user.userId,
      studentName: user.name,
      propertyId: typeof body.propertyId === 'string' ? body.propertyId : '',
      propertyName: body.propertyName.trim(),
      roomDetails: typeof body.roomDetails === 'string' ? body.roomDetails.trim() : '',
      moveInDate: body.moveInDate.trim(),
      agreedRent: Number(body.agreedRent) || 0,
      agreedDeposit: Number(body.agreedDeposit) || 0,
      additionalCharges:
        typeof body.additionalCharges === 'string' ? body.additionalCharges.trim() : '',
      conditionChecklist: {
        wallsAndPaint: body.conditionChecklist?.wallsAndPaint || 'Good',
        electricalAndLights: body.conditionChecklist?.electricalAndLights || 'Working',
        plumbingAndBath: body.conditionChecklist?.plumbingAndBath || 'Good',
        furnitureAndLocks: body.conditionChecklist?.furnitureAndLocks || 'Intact',
      },
      conditionNotes:
        typeof body.conditionNotes === 'string' ? body.conditionNotes.trim() : '',
      photographs: safePhotos,
      consentShareWithParent: Boolean(body.consentShareWithParent),
      consentShareWithOwner: Boolean(body.consentShareWithOwner),
      shareToken: crypto.randomBytes(8).toString('hex'),
      timestamp: new Date().toISOString(),
    };

    store.moveInRecords.unshift(record);
    addActivity('Saved move-in condition record', user.name, record.propertyName);
    saveStore();
    res.status(201).json({ record });
  });

  // Consent-first read-only parent share route
  app.get('/api/move-in/share/:token', (req, res) => {
    const record = store.moveInRecords.find(
      (r) => r.shareToken === req.params.token,
    );
    if (!record) {
      res.status(404).json({ error: 'Move-in record not found.' });
      return;
    }
    if (!record.consentShareWithParent) {
      res.status(403).json({
        error: 'Read-only sharing has not been consented to by the student.',
      });
      return;
    }
    res.json({ record });
  });

  // Admin review routes
  app.get(
    '/api/admin/overview',
    requireRole('admin'),
    (_req: AuthenticatedRequest, res) => {
      store.properties = recomputeAllProperties(store.properties);
      res.json({
        properties: store.properties,
        activities: store.activities,
        stats: {
          totalListings: store.properties.length,
          pendingReview: store.properties.filter(
            (p) => p.listingStatus === 'pending_review',
          ).length,
          flaggedListings: store.properties.filter((p) => p.flags.length > 0)
            .length,
          registeredUsers: store.users.length,
          moveInRecords: store.moveInRecords.length,
        },
      });
    },
  );

  app.patch(
    '/api/admin/properties/:id/status',
    requireRole('admin'),
    (req: AuthenticatedRequest, res) => {
      const { status, reviewNote } = req.body ?? {};
      const validStatuses: ListingStatus[] = [
        'approved',
        'pending_review',
        'changes_requested',
        'rejected',
      ];
      if (!validStatuses.includes(status)) {
        res.status(400).json({ error: 'Invalid listing review status.' });
        return;
      }
      const prop = store.properties.find((p) => p.propertyId === req.params.id);
      if (!prop) {
        res.status(404).json({ error: 'Property listing not found.' });
        return;
      }
      prop.listingStatus = status;
      prop.reviewNote =
        typeof reviewNote === 'string' ? reviewNote.trim() : prop.reviewNote;
      prop.updatedAt = new Date().toISOString();
      addActivity(`Marked listing as ${status}`, req.authUser!.name, prop.propertyName);
      saveStore();
      res.json({ property: prop });
    },
  );

  // Vite middleware in dev or static serving in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RentDirect server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RentDirect server:', err);
  process.exit(1);
});

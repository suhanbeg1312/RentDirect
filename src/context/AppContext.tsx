import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { StudentMatchPreferences } from '../shared/housingUtils.ts';
import type {
  CollegeCampus,
  ListingStatus,
  MoveInRecord,
  NearbyFacility,
  PublicPropertyListing,
  UserProfile,
  UserRole,
} from '../shared/types.ts';

export type AppRoute =
  | { name: 'home' }
  | { name: 'explore'; query?: string; collegeId?: string; maxBudget?: number }
  | { name: 'match' }
  | { name: 'property'; propertyId: string }
  | { name: 'compare' }
  | { name: 'calculator'; propertyId?: string }
  | { name: 'move-in'; propertyId?: string; shareToken?: string }
  | { name: 'how-it-works' }
  | { name: 'about' }
  | { name: 'auth'; mode?: 'login' | 'register' | 'admin'; defaultRole?: UserRole }
  | { name: 'dashboard'; tab?: 'student' | 'owner' | 'admin' };

interface AppContextValue {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  user: UserProfile | null;
  token: string | null;
  properties: PublicPropertyListing[];
  colleges: CollegeCampus[];
  facilities: NearbyFacility[];
  selectedCollegeId: string;
  setSelectedCollegeId: (id: string) => void;
  studentPrefs: StudentMatchPreferences;
  setStudentPrefs: React.Dispatch<React.SetStateAction<StudentMatchPreferences>>;
  compareIds: string[];
  toggleCompare: (propertyId: string) => { added: boolean; message?: string };
  clearCompare: () => void;
  savedIds: string[];
  recentlyViewedIds: string[];
  moveInRecords: MoveInRecord[];
  loading: boolean;
  error: string | null;
  toast: string | null;
  showToast: (msg: string) => void;
  refreshProperties: () => Promise<void>;
  refreshStudentData: () => Promise<void>;
  loginWithCredentials: (email: string, password: string) => Promise<void>;
  registerAccount: (payload: {
    name: string;
    email: string;
    password: string;
    role: 'student' | 'owner';
    phoneNumber: string;
    college?: string;
  }) => Promise<void>;
  demoLogin: (role: 'student' | 'owner') => Promise<void>;
  claimAdmin: (passcode: string) => Promise<void>;
  loginAdmin: (passcode: string) => Promise<void>;
  logout: () => void;
  toggleSaved: (propertyId: string) => Promise<void>;
  recordViewed: (propertyId: string) => Promise<void>;
  apiFetch: <T>(url: string, init?: RequestInit) => Promise<T>;
  updateAdminListingStatus: (
    propertyId: string,
    status: ListingStatus,
    reviewNote: string,
  ) => Promise<void>;
  tourPropertyId: string | null;
  openTour: (propertyId: string) => void;
  closeTour: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() => {
    const params = new URLSearchParams(window.location.search);
    const share = params.get('share');
    if (share) {
      return { name: 'move-in', shareToken: share };
    }
    return { name: 'home' };
  });

  // Token is strictly held in React memory (never persisted to localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [properties, setProperties] = useState<PublicPropertyListing[]>([]);
  const [colleges, setColleges] = useState<CollegeCampus[]>([]);
  const [facilities, setFacilities] = useState<NearbyFacility[]>([]);
  const [selectedCollegeId, setSelectedCollegeIdState] = useState<string>('kcc-itm');
  const [studentPrefs, setStudentPrefsState] = useState<StudentMatchPreferences>({
    monthlyBudget: 14000,
    collegeId: 'kcc-itm',
    maxDistanceKm: 3,
    foodPreference: 'any',
    roomType: 'any',
    requiredAmenities: ['High-Speed Wi-Fi', 'Study Desk & Chair'],
  });

  const setSelectedCollegeId = useCallback((id: string) => {
    setSelectedCollegeIdState(id);
    setStudentPrefsState((prev) =>
      prev.collegeId === id ? prev : { ...prev, collegeId: id },
    );
  }, []);

  const setStudentPrefs: React.Dispatch<
    React.SetStateAction<StudentMatchPreferences>
  > = useCallback((updater) => {
    setStudentPrefsState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (next.collegeId !== prev.collegeId) {
        setSelectedCollegeIdState(next.collegeId);
      }
      return next;
    });
  }, []);
  const [compareIds, setCompareIds] = useState<string[]>([
    'sample-pg-101',
    'sample-pg-102',
  ]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [moveInRecords, setMoveInRecords] = useState<MoveInRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [tourPropertyId, setTourPropertyId] = useState<string | null>(null);

  const openTour = useCallback((propertyId: string) => {
    setTourPropertyId(propertyId);
  }, []);

  const closeTour = useCallback(() => {
    setTourPropertyId(null);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const apiFetch = useCallback(
    async <T,>(
      url: string,
      init?: RequestInit,
      overrideToken?: string | null,
    ): Promise<T> => {
      const activeToken = overrideToken !== undefined ? overrideToken : token;
      const headers = new Headers(init?.headers || {});
      if (!headers.has('Content-Type') && init?.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (activeToken) {
        headers.set('Authorization', `Bearer ${activeToken}`);
      }
      const res = await fetch(url, { ...init, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [token],
  );

  const refreshProperties = useCallback(
    async (overrideToken?: string | null, roleOverride?: UserRole) => {
      const effectiveRole = roleOverride ?? user?.role;
      const scope = effectiveRole === 'admin' ? '?scope=all' : '';
      const data = await apiFetch<{ properties: PublicPropertyListing[] }>(
        `/api/properties${scope}`,
        undefined,
        overrideToken,
      );
      setProperties(data.properties);
    },
    [apiFetch, user?.role],
  );

  const refreshStudentData = useCallback(
    async (overrideToken?: string | null) => {
      const activeToken = overrideToken !== undefined ? overrideToken : token;
      if (!activeToken) {
        setSavedIds([]);
        setRecentlyViewedIds([]);
        setMoveInRecords([]);
        return;
      }
      const [stateRes, moveRes] = await Promise.all([
        apiFetch<{ savedIds: string[]; recentlyViewedIds: string[] }>(
          '/api/student/state',
          undefined,
          activeToken,
        ),
        apiFetch<{ records: MoveInRecord[] }>(
          '/api/move-in',
          undefined,
          activeToken,
        ),
      ]);
      setSavedIds(stateRes.savedIds);
      setRecentlyViewedIds(stateRes.recentlyViewedIds);
      setMoveInRecords(moveRes.records);
    },
    [apiFetch, token],
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const [refRes, propRes] = await Promise.all([
          fetch('/api/reference').then((r) => r.json()),
          fetch('/api/properties').then((r) => r.json()),
        ]);
        if (!active) return;
        setColleges(refRes.colleges || []);
        setFacilities(refRes.facilities || []);
        setProperties(propRes.properties || []);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load listings.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const applySession = useCallback(
    async (newToken: string, newUser: UserProfile) => {
      setToken(newToken);
      setUser(newUser);
      await Promise.all([
        refreshProperties(newToken, newUser.role),
        refreshStudentData(newToken),
      ]);
    },
    [refreshProperties, refreshStudentData],
  );

  const loginWithCredentials = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch<{ token: string; user: UserProfile }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        },
        null,
      );
      await applySession(res.token, res.user);
      showToast(`Signed in as ${res.user.name}`);
      navigate({ name: 'dashboard', tab: res.user.role });
    },
    [apiFetch, applySession, navigate, showToast],
  );

  const registerAccount = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      role: 'student' | 'owner';
      phoneNumber: string;
      college?: string;
    }) => {
      const res = await apiFetch<{ token: string; user: UserProfile }>(
        '/api/auth/register',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
        null,
      );
      await applySession(res.token, res.user);
      showToast(`Account created for ${res.user.name}`);
      navigate({ name: 'dashboard', tab: res.user.role });
    },
    [apiFetch, applySession, navigate, showToast],
  );

  const demoLogin = useCallback(
    async (role: 'student' | 'owner') => {
      const res = await apiFetch<{ token: string; user: UserProfile }>(
        '/api/auth/demo-login',
        {
          method: 'POST',
          body: JSON.stringify({ role }),
        },
        null,
      );
      await applySession(res.token, res.user);
      showToast(`Entered Demo Mode as ${res.user.name}`);
      navigate({ name: 'dashboard', tab: res.user.role });
    },
    [apiFetch, applySession, navigate, showToast],
  );

  const claimAdmin = useCallback(
    async (passcode: string) => {
      const res = await apiFetch<{ token: string; user: UserProfile }>(
        '/api/admin/claim',
        {
          method: 'POST',
          body: JSON.stringify({ passcode }),
        },
        null,
      );
      await applySession(res.token, res.user);
      showToast('Admin access claimed and signed in');
      navigate({ name: 'dashboard', tab: 'admin' });
    },
    [apiFetch, applySession, navigate, showToast],
  );

  const loginAdmin = useCallback(
    async (passcode: string) => {
      const res = await apiFetch<{ token: string; user: UserProfile }>(
        '/api/admin/login',
        {
          method: 'POST',
          body: JSON.stringify({ passcode }),
        },
        null,
      );
      await applySession(res.token, res.user);
      showToast('Signed in to Admin Review Console');
      navigate({ name: 'dashboard', tab: 'admin' });
    },
    [apiFetch, applySession, navigate, showToast],
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setSavedIds([]);
    setRecentlyViewedIds([]);
    setMoveInRecords([]);
    void refreshProperties(null, undefined);
    showToast('Signed out');
    navigate({ name: 'home' });
  }, [navigate, refreshProperties, showToast]);

  const toggleCompare = useCallback(
    (propertyId: string) => {
      if (compareIds.includes(propertyId)) {
        setCompareIds((prev) => prev.filter((id) => id !== propertyId));
        return { added: false, message: 'Removed from comparison' };
      }
      if (compareIds.length >= 4) {
        showToast('You can compare up to 4 properties at a time.');
        return { added: false, message: 'Maximum 4 properties reached' };
      }
      setCompareIds((prev) => [...prev, propertyId]);
      showToast('Added to side-by-side comparison');
      return { added: true };
    },
    [compareIds, showToast],
  );

  const clearCompare = useCallback(() => {
    setCompareIds([]);
  }, []);

  const toggleSaved = useCallback(
    async (propertyId: string) => {
      if (!token) {
        showToast('Sign in as a student to save properties.');
        navigate({ name: 'auth', mode: 'login' });
        return;
      }
      const res = await apiFetch<{ saved: boolean; savedIds: string[] }>(
        `/api/student/saved/${propertyId}`,
        { method: 'POST' },
      );
      setSavedIds(res.savedIds);
      showToast(res.saved ? 'Saved to your shortlist' : 'Removed from saved listings');
    },
    [apiFetch, navigate, showToast, token],
  );

  const recordViewed = useCallback(
    async (propertyId: string) => {
      if (!token) return;
      try {
        const res = await apiFetch<{ recentlyViewedIds: string[] }>(
          `/api/student/viewed/${propertyId}`,
          { method: 'POST' },
        );
        setRecentlyViewedIds(res.recentlyViewedIds);
      } catch {
        // non-blocking view tracking
      }
    },
    [apiFetch, token],
  );

  const updateAdminListingStatus = useCallback(
    async (propertyId: string, status: ListingStatus, reviewNote: string) => {
      await apiFetch(`/api/admin/properties/${propertyId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reviewNote }),
      });
      await refreshProperties();
      showToast(`Listing updated to ${status.replace('_', ' ')}`);
    },
    [apiFetch, refreshProperties, showToast],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      navigate,
      user,
      token,
      properties,
      colleges,
      facilities,
      selectedCollegeId,
      setSelectedCollegeId,
      studentPrefs,
      setStudentPrefs,
      compareIds,
      toggleCompare,
      clearCompare,
      savedIds,
      recentlyViewedIds,
      moveInRecords,
      loading,
      error,
      toast,
      showToast,
      refreshProperties: () => refreshProperties(),
      refreshStudentData: () => refreshStudentData(),
      loginWithCredentials,
      registerAccount,
      demoLogin,
      claimAdmin,
      loginAdmin,
      logout,
      toggleSaved,
      recordViewed,
      apiFetch: (url, init) => apiFetch(url, init),
      updateAdminListingStatus,
      tourPropertyId,
      openTour,
      closeTour,
    }),
    [
      route,
      navigate,
      user,
      token,
      properties,
      colleges,
      facilities,
      selectedCollegeId,
      setSelectedCollegeId,
      studentPrefs,
      setStudentPrefs,
      compareIds,
      toggleCompare,
      clearCompare,
      savedIds,
      recentlyViewedIds,
      moveInRecords,
      loading,
      error,
      toast,
      showToast,
      refreshProperties,
      refreshStudentData,
      loginWithCredentials,
      registerAccount,
      demoLogin,
      claimAdmin,
      loginAdmin,
      logout,
      toggleSaved,
      recordViewed,
      apiFetch,
      updateAdminListingStatus,
      tourPropertyId,
      openTour,
      closeTour,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}

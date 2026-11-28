import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  FileCheck2,
  LogOut,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { PropertyCard } from '../components/PropertyCard.tsx';
import { useApp } from '../context/AppContext.tsx';
import { formatINR } from '../shared/housingUtils.ts';
import { SAMPLE_IMAGES } from '../shared/sampleData.ts';
import type {
  CostConfidence,
  FoodAvailability,
  GenderPreference,
  ListingStatus,
  PanoramaScene,
  PlatformActivityItem,
  PropertyListing,
  PublicPropertyListing,
  RoomType,
} from '../shared/types.ts';

interface DashboardsPageProps {
  initialTab?: 'student' | 'owner' | 'admin';
}

const AMENITY_CHOICES = [
  'High-Speed Wi-Fi',
  'Study Desk & Chair',
  'RO Drinking Water',
  'Power Backup',
  'Air Conditioning',
  'Washing Machine',
  'Attached Washroom',
  'Housekeeping',
  'CCTV Security',
  'Two-Wheeler Parking',
  'Shared Kitchen',
];

export function DashboardsPage({ initialTab }: DashboardsPageProps) {
  const {
    user,
    token,
    logout,
    navigate,
    properties,
    savedIds,
    compareIds,
    recentlyViewedIds,
    moveInRecords,
    refreshProperties,
    apiFetch,
    updateAdminListingStatus,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'student' | 'owner' | 'admin'>(
    initialTab || user?.role || 'student',
  );

  useEffect(() => {
    if (user) {
      setActiveTab(user.role);
    }
  }, [user]);

  if (!user || !token) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">
          Protected Dashboard Access
        </h1>
        <p className="text-sm text-slate-600">
          Sign in as a Student, Property Owner, or Admin Moderator to access
          your dashboard.
        </p>
        <button
          type="button"
          onClick={() => navigate({ name: 'auth', mode: 'login' })}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg cursor-pointer"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Account Strip */}
      <div className="surface-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-teal-800">
            {user.role.toUpperCase()} WORKSPACE ·{' '}
            {user.isDemoAccount ? 'Development Demo Mode' : 'Authenticated Session'}
          </div>
          <h1 className="text-xl sm:text-2xl font-display font-semibold text-slate-900 mt-0.5">
            {user.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {user.email}
            {user.college ? ` · ${user.college}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>

      {activeTab === 'student' && (
        <StudentDashboardView
          properties={properties}
          savedIds={savedIds}
          compareIds={compareIds}
          recentlyViewedIds={recentlyViewedIds}
          moveInRecordsCount={moveInRecords.length}
          navigate={navigate}
          user={user}
        />
      )}

      {activeTab === 'owner' && (
        <OwnerDashboardView
          userId={user.userId}
          ownerName={user.name}
          ownerPhone={user.phoneNumber}
          ownerEmail={user.email}
          properties={properties}
          refreshProperties={refreshProperties}
          apiFetch={apiFetch}
          navigate={navigate}
          showToast={showToast}
        />
      )}

      {activeTab === 'admin' && (
        <AdminDashboardView
          apiFetch={apiFetch}
          updateAdminListingStatus={updateAdminListingStatus}
          navigate={navigate}
        />
      )}
    </div>
  );
}

function StudentDashboardView({
  properties,
  savedIds,
  compareIds,
  recentlyViewedIds,
  moveInRecordsCount,
  navigate,
  user,
}: {
  properties: PublicPropertyListing[];
  savedIds: string[];
  compareIds: string[];
  recentlyViewedIds: string[];
  moveInRecordsCount: number;
  navigate: ReturnType<typeof useApp>['navigate'];
  user: NonNullable<ReturnType<typeof useApp>['user']>;
}) {
  const savedProps = properties.filter((p) => savedIds.includes(p.propertyId));
  const viewedProps = recentlyViewedIds
    .map((id) => properties.find((p) => p.propertyId === id))
    .filter((p): p is PublicPropertyListing => Boolean(p));

  return (
    <div className="space-y-10">
      {/* Quick Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="surface-card rounded-2xl p-5">
          <span className="text-xs text-slate-500">Saved Listings</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {savedProps.length}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-5">
          <span className="text-xs text-slate-500">In Comparison</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {compareIds.length} / 4
          </p>
          <button
            type="button"
            onClick={() => navigate({ name: 'compare' })}
            className="text-xs font-semibold text-teal-800 mt-1 cursor-pointer"
          >
            Open Compare →
          </button>
        </div>
        <div className="surface-card rounded-2xl p-5">
          <span className="text-xs text-slate-500">Recently Viewed</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {viewedProps.length}
          </p>
        </div>
        <div className="surface-card rounded-2xl p-5">
          <span className="text-xs text-slate-500">Move-In Records</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {moveInRecordsCount}
          </p>
          <button
            type="button"
            onClick={() => navigate({ name: 'move-in' })}
            className="text-xs font-semibold text-teal-800 mt-1 cursor-pointer"
          >
            Manage Records →
          </button>
        </div>
      </div>

      {/* Saved Properties */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Saved Shortlist
          </h2>
          <button
            type="button"
            onClick={() => navigate({ name: 'explore' })}
            className="text-xs font-semibold text-teal-800 cursor-pointer"
          >
            Browse more PGs →
          </button>
        </div>
        {savedProps.length === 0 ? (
          <div className="surface-card rounded-2xl p-8 text-center space-y-2">
            <p className="text-sm font-medium text-slate-900">
              No saved properties yet
            </p>
            <p className="text-xs text-slate-500">
              Click the bookmark icon on any PG card to keep it here for quick
              follow-up.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedProps.map((p) => (
              <PropertyCard key={p.propertyId} property={p} />
            ))}
          </div>
        )}
      </section>

      {/* Recently Viewed */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Recently Viewed Listings
        </h2>
        {viewedProps.length === 0 ? (
          <p className="text-sm text-slate-500">
            Listings you open in detail view appear here automatically.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {viewedProps.map((p) => (
              <PropertyCard key={p.propertyId} property={p} />
            ))}
          </div>
        )}
      </section>

      {/* Profile & Move-in Documentation Link */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="surface-card rounded-2xl p-6 space-y-2">
          <h2 className="text-base font-semibold text-slate-900">
            Student Profile
          </h2>
          <div className="text-sm text-slate-700 space-y-1 pt-1">
            <div>Name: {user.name}</div>
            <div>Email: {user.email}</div>
            <div>Phone: {user.phoneNumber || 'Not provided'}</div>
            <div>Campus: {user.college || 'Not specified'}</div>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              Move-In Condition Documentation
            </h2>
            <p className="text-xs text-slate-600">
              Upload room condition photos, record agreed rent &amp; deposit,
              and generate a consent-based read-only link for parents.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ name: 'move-in' })}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg self-start cursor-pointer"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>Open Move-In Workspace</span>
          </button>
        </div>
      </section>
    </div>
  );
}

function OwnerDashboardView({
  userId,
  ownerName,
  ownerPhone,
  ownerEmail,
  properties,
  refreshProperties,
  apiFetch,
  navigate,
  showToast,
}: {
  userId: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  properties: PublicPropertyListing[];
  refreshProperties: () => Promise<void>;
  apiFetch: ReturnType<typeof useApp>['apiFetch'];
  navigate: ReturnType<typeof useApp>['navigate'];
  showToast: (msg: string) => void;
}) {
  const myListings = useMemo(
    () => properties.filter((p) => p.ownerId === userId),
    [properties, userId],
  );

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [propertyName, setPropertyName] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('Greater Noida');
  const [locality, setLocality] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState(ownerPhone);
  const [latitude, setLatitude] = useState('28.4750');
  const [longitude, setLongitude] = useState('77.4840');
  const [roomType, setRoomType] = useState<RoomType>('Twin Sharing');
  const [genderPreference, setGenderPreference] = useState<GenderPreference>('Co-ed');
  const [foodAvailability, setFoodAvailability] =
    useState<FoodAvailability>('Included (3 Meals)');

  const [rentAmt, setRentAmt] = useState('8500');
  const [rentConf, setRentConf] = useState<CostConfidence>('confirmed');
  const [depositAmt, setDepositAmt] = useState('8500');
  const [depositConf, setDepositConf] = useState<CostConfidence>('confirmed');
  const [elecAmt, setElecAmt] = useState('900');
  const [elecConf, setElecConf] = useState<CostConfidence>('estimated');
  const [maintAmt, setMaintAmt] = useState('300');
  const [maintConf, setMaintConf] = useState<CostConfidence>('confirmed');
  const [foodAmt, setFoodAmt] = useState('3000');
  const [foodConf, setFoodConf] = useState<CostConfidence>('confirmed');
  const [netAmt, setNetAmt] = useState('0');
  const [netConf, setNetConf] = useState<CostConfidence>('confirmed');

  const [amenities, setAmenities] = useState<string[]>([
    'High-Speed Wi-Fi',
    'Study Desk & Chair',
    'RO Drinking Water',
  ]);
  const [rulesText, setRulesText] = useState(
    '30-day notice period prior to move-out\nQuiet study hours after 10:30 PM',
  );
  const [imageUrlInput, setImageUrlInput] = useState<string>(SAMPLE_IMAGES.twinRoom);
  const [attachSamplePano, setAttachSamplePano] = useState(false);
  const [customPanoUrl, setCustomPanoUrl] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setPropertyName('');
    setDescription('');
    setCity('Greater Noida');
    setLocality('');
    setAddress('');
    setPhone(ownerPhone);
    setLatitude('28.4750');
    setLongitude('77.4840');
    setRoomType('Twin Sharing');
    setGenderPreference('Co-ed');
    setFoodAvailability('Included (3 Meals)');
    setRentAmt('8500');
    setRentConf('confirmed');
    setDepositAmt('8500');
    setDepositConf('confirmed');
    setElecAmt('900');
    setElecConf('estimated');
    setMaintAmt('300');
    setMaintConf('confirmed');
    setFoodAmt('3000');
    setFoodConf('confirmed');
    setNetAmt('0');
    setNetConf('confirmed');
    setAmenities(['High-Speed Wi-Fi', 'Study Desk & Chair', 'RO Drinking Water']);
    setRulesText('30-day notice period prior to move-out');
    setImageUrlInput(SAMPLE_IMAGES.twinRoom);
    setAttachSamplePano(false);
    setCustomPanoUrl('');
  };

  const openEdit = (p: PublicPropertyListing) => {
    setEditingId(p.propertyId);
    setPropertyName(p.propertyName);
    setDescription(p.description);
    setCity(p.city);
    setLocality(p.locality);
    setAddress(p.address);
    setPhone(p.ownerPhone);
    setLatitude(p.latitude !== null ? String(p.latitude) : '');
    setLongitude(p.longitude !== null ? String(p.longitude) : '');
    setRoomType(p.roomType);
    setGenderPreference(p.genderPreference);
    setFoodAvailability(p.foodAvailability);
    setRentAmt(p.monthlyRent.amount !== null ? String(p.monthlyRent.amount) : '');
    setRentConf(p.monthlyRent.confidence);
    setDepositAmt(
      p.securityDeposit.amount !== null ? String(p.securityDeposit.amount) : '',
    );
    setDepositConf(p.securityDeposit.confidence);
    setElecAmt(
      p.electricityCharges.amount !== null
        ? String(p.electricityCharges.amount)
        : '',
    );
    setElecConf(p.electricityCharges.confidence);
    setMaintAmt(
      p.maintenanceCharges.amount !== null
        ? String(p.maintenanceCharges.amount)
        : '',
    );
    setMaintConf(p.maintenanceCharges.confidence);
    setFoodAmt(p.foodCharges.amount !== null ? String(p.foodCharges.amount) : '');
    setFoodConf(p.foodCharges.confidence);
    setNetAmt(
      p.internetCharges.amount !== null ? String(p.internetCharges.amount) : '',
    );
    setNetConf(p.internetCharges.confidence);
    setAmenities(p.amenities);
    setRulesText(p.rules.join('\n'));
    setImageUrlInput(p.propertyImages[0] || '');
    setAttachSamplePano(
      p.panoramaImages.some((pn) => pn.imageUrl === SAMPLE_IMAGES.panoBedroom),
    );
    const custom = p.panoramaImages.find(
      (pn) =>
        pn.imageUrl !== SAMPLE_IMAGES.panoBedroom &&
        pn.imageUrl !== SAMPLE_IMAGES.panoLounge,
    );
    setCustomPanoUrl(custom?.imageUrl || '');
    setShowForm(true);
  };

  const handleSaveProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const panoramas: PanoramaScene[] = [];
      if (attachSamplePano) {
        panoramas.push({
          id: 'owner-sample-pano-1',
          title: 'Sample Room Panorama (360°)',
          imageUrl: SAMPLE_IMAGES.panoBedroom,
          isSampleDemo: true,
        });
      }
      if (customPanoUrl.trim()) {
        panoramas.push({
          id: 'owner-custom-pano',
          title: 'Owner Uploaded 360° View',
          imageUrl: customPanoUrl.trim(),
          isSampleDemo: false,
        });
      }

      const toCost = (amtStr: string, conf: CostConfidence) => ({
        amount:
          conf === 'not_provided' || amtStr.trim() === ''
            ? null
            : Math.max(0, Number(amtStr) || 0),
        confidence:
          conf === 'not_provided' || amtStr.trim() === ''
            ? ('not_provided' as const)
            : conf,
      });

      const payload = {
        propertyName: propertyName.trim(),
        description: description.trim(),
        city: city.trim(),
        locality: locality.trim(),
        address: address.trim(),
        ownerName,
        ownerPhone: phone.trim(),
        ownerEmail,
        latitude: latitude.trim() ? Number(latitude) : null,
        longitude: longitude.trim() ? Number(longitude) : null,
        roomType,
        genderPreference,
        foodAvailability,
        monthlyRent: toCost(rentAmt, rentConf),
        securityDeposit: toCost(depositAmt, depositConf),
        electricityCharges: toCost(elecAmt, elecConf),
        maintenanceCharges: toCost(maintAmt, maintConf),
        foodCharges: toCost(foodAmt, foodConf),
        internetCharges: toCost(netAmt, netConf),
        amenities,
        rules: rulesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        propertyImages: imageUrlInput.trim() ? [imageUrlInput.trim()] : [],
        panoramaImages: panoramas,
      };

      if (editingId) {
        await apiFetch(`/api/properties/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Listing updated');
      } else {
        await apiFetch('/api/properties', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Listing submitted for moderator review');
      }

      await refreshProperties();
      setShowForm(false);
      resetForm();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save listing');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (propertyId: string, name: string) => {
    try {
      await apiFetch(`/api/properties/${propertyId}`, { method: 'DELETE' });
      await refreshProperties();
      showToast(`Deleted "${name}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            My Managed Properties ({myListings.length})
          </h2>
          <p className="text-xs text-slate-500">
            Add or update room pricing, cost confidence tags, amenities, and
            360° panoramas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (showForm) {
              setShowForm(false);
              resetForm();
            } else {
              resetForm();
              setShowForm(true);
            }
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Cancel Form' : 'Add New Property'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSaveProperty}
          className="surface-card rounded-2xl p-6 space-y-6"
        >
          <h3 className="text-base font-semibold text-slate-900">
            {editingId ? 'Edit Property Listing' : 'Add New Property Listing'}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Property Name *
              </label>
              <input
                type="text"
                required
                value={propertyName}
                onChange={(e) => setPropertyName(e.target.value)}
                placeholder="e.g. Shivalik Student Residency"
                className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">City *</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Locality *
              </label>
              <input
                type="text"
                required
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="e.g. Knowledge Park III"
                className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Full Street Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Plot number, street, landmark, PIN code"
                className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Owner Contact Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe room layout, study atmosphere, and nearby transit..."
              className="w-full p-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Room Type
              </label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value as RoomType)}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-[#12070c] text-slate-900 focus:outline-none focus:border-teal-400"
              >
                <option value="Single Occupancy">Single Occupancy</option>
                <option value="Twin Sharing">Twin Sharing</option>
                <option value="Triple Sharing">Triple Sharing</option>
                <option value="Studio Room">Studio Room</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Preference
              </label>
              <select
                value={genderPreference}
                onChange={(e) =>
                  setGenderPreference(e.target.value as GenderPreference)
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-[#12070c] text-slate-900 focus:outline-none focus:border-teal-400"
              >
                <option value="Co-ed">Co-ed</option>
                <option value="Boys">Boys</option>
                <option value="Girls">Girls</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Food Availability
              </label>
              <select
                value={foodAvailability}
                onChange={(e) =>
                  setFoodAvailability(e.target.value as FoodAvailability)
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-[#12070c] text-slate-900 focus:outline-none focus:border-teal-400"
              >
                <option value="Included (3 Meals)">Included (3 Meals)</option>
                <option value="Optional Meal Plan">Optional Meal Plan</option>
                <option value="Shared Kitchen Only">Shared Kitchen Only</option>
                <option value="Not Included">Not Included</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Latitude
              </label>
              <input
                type="text"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono bg-[#12070c] text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Longitude
              </label>
              <input
                type="text"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono bg-[#12070c] text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
          </div>

          {/* Cost & Confidence Grid */}
          <div className="pt-2 border-t border-slate-100 space-y-3">
            <span className="block text-xs font-semibold text-slate-900">
              Pricing &amp; Cost Confidence Labels (INR)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  label: 'Monthly Rent',
                  amt: rentAmt,
                  setAmt: setRentAmt,
                  conf: rentConf,
                  setConf: setRentConf,
                },
                {
                  label: 'Security Deposit',
                  amt: depositAmt,
                  setAmt: setDepositAmt,
                  conf: depositConf,
                  setConf: setDepositConf,
                },
                {
                  label: 'Electricity / mo',
                  amt: elecAmt,
                  setAmt: setElecAmt,
                  conf: elecConf,
                  setConf: setElecConf,
                },
                {
                  label: 'Maintenance / mo',
                  amt: maintAmt,
                  setAmt: setMaintAmt,
                  conf: maintConf,
                  setConf: setMaintConf,
                },
                {
                  label: 'Food / mo',
                  amt: foodAmt,
                  setAmt: setFoodAmt,
                  conf: foodConf,
                  setConf: setFoodConf,
                },
                {
                  label: 'Internet / mo',
                  amt: netAmt,
                  setAmt: setNetAmt,
                  conf: netConf,
                  setConf: setNetConf,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2"
                >
                  <label className="block text-xs font-medium text-slate-700">
                    {item.label}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      value={item.amt}
                      onChange={(e) => item.setAmt(e.target.value)}
                      placeholder="Amount"
                      className="h-9 px-2.5 text-xs font-mono bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded focus:outline-none focus:border-teal-400"
                    />
                    <select
                      value={item.conf}
                      onChange={(e) =>
                        item.setConf(e.target.value as CostConfidence)
                      }
                      className="h-9 px-2 text-xs bg-[#12070c] text-slate-900 border border-slate-300 rounded focus:outline-none focus:border-teal-400"
                    >
                      <option value="confirmed">Confirmed</option>
                      <option value="estimated">Estimated</option>
                      <option value="not_provided">Not provided</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Amenities & Rules */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-slate-800">
                Amenities
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {AMENITY_CHOICES.map((a) => (
                  <label
                    key={a}
                    className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={amenities.includes(a)}
                      onChange={() =>
                        setAmenities((prev) =>
                          prev.includes(a)
                            ? prev.filter((x) => x !== a)
                            : [...prev, a],
                        )
                      }
                      className="accent-teal-400"
                    />
                    <span>{a}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-800">
                House Rules (one per line)
              </label>
              <textarea
                rows={4}
                value={rulesText}
                onChange={(e) => setRulesText(e.target.value)}
                className="w-full p-3 text-xs bg-[#12070c] text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
          </div>

          {/* Media & 360 Panorama */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700">
                Primary Property Image URL (or keep sample photo)
              </label>
              <input
                type="text"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="/src/assets/images/..."
                className="w-full h-10 px-3 text-xs bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700">
                360° Panorama Tour Attachment
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={attachSamplePano}
                  onChange={(e) => setAttachSamplePano(e.target.checked)}
                  className="accent-teal-400"
                />
                <span>Attach sample equirectangular bedroom 360° demo</span>
              </label>
              <input
                type="text"
                value={customPanoUrl}
                onChange={(e) => setCustomPanoUrl(e.target.value)}
                placeholder="Or paste equirectangular panorama image URL (https://...)"
                className="w-full h-9 px-3 text-xs bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 disabled:opacity-50 rounded-lg cursor-pointer"
          >
            {saving
              ? 'Saving...'
              : editingId
                ? 'Save Property Changes'
                : 'Submit Property Listing'}
          </button>
        </form>
      )}

      {/* Owner Listings List */}
      {myListings.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900">
            You have not listed any properties yet
          </p>
          <p className="text-xs text-slate-500">
            Click &ldquo;Add New Property&rdquo; above to publish a listing with
            transparent rent, deposit, and house rules.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {myListings.map((p) => (
            <div
              key={p.propertyId}
              className="surface-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-900">
                    Status: {p.listingStatus.replace('_', ' ')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Completeness: {p.informationCompleteness}%</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {p.isSampleDemo ? 'Sample Demo Property' : 'Owner Submitted'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate({ name: 'property', propertyId: p.propertyId })
                  }
                  className="text-base font-semibold text-slate-900 hover:text-teal-800 text-left cursor-pointer"
                >
                  {p.propertyName}
                </button>
                <p className="text-xs text-slate-600">
                  {p.locality}, {p.city} · Rent:{' '}
                  <span className="font-mono tabular-nums font-semibold">
                    {formatINR(p.monthlyRent.amount)}
                  </span>{' '}
                  · Deposit:{' '}
                  <span className="font-mono tabular-nums font-semibold">
                    {formatINR(p.securityDeposit.amount)}
                  </span>
                </p>

                {p.flags.length > 0 && (
                  <div className="pt-1 flex items-start gap-1.5 text-xs text-amber-800">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Review flags ({p.flags.length}):{' '}
                      {p.flags.map((f) => f.title).join(', ')}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-[#1e0e15] border border-slate-300 hover:border-teal-400 rounded-lg cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(p.propertyId, p.propertyName)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminDashboardView({
  apiFetch,
  updateAdminListingStatus,
  navigate,
}: {
  apiFetch: ReturnType<typeof useApp>['apiFetch'];
  updateAdminListingStatus: ReturnType<typeof useApp>['updateAdminListingStatus'];
  navigate: ReturnType<typeof useApp>['navigate'];
}) {
  const [adminProperties, setAdminProperties] = useState<PropertyListing[]>([]);
  const [activities, setActivities] = useState<PlatformActivityItem[]>([]);
  const [stats, setStats] = useState({
    totalListings: 0,
    pendingReview: 0,
    flaggedListings: 0,
    registeredUsers: 0,
    moveInRecords: 0,
  });
  const [queueFilter, setQueueFilter] = useState<
    'all' | 'pending' | 'flagged' | 'duplicates' | 'incomplete'
  >('all');
  const [noteByProp, setNoteByProp] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiFetch<{
        properties: PropertyListing[];
        activities: PlatformActivityItem[];
        stats: typeof stats;
      }>('/api/admin/overview');
      setAdminProperties(res.properties);
      setActivities(res.activities);
      setStats(res.stats);
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const filteredQueue = useMemo(() => {
    return adminProperties.filter((p) => {
      if (queueFilter === 'pending') return p.listingStatus === 'pending_review';
      if (queueFilter === 'flagged') return p.flags.length > 0;
      if (queueFilter === 'duplicates') {
        return p.flags.some(
          (f) => f.code === 'DUPLICATE_PHONE' || f.code === 'DUPLICATE_IMAGE',
        );
      }
      if (queueFilter === 'incomplete') return p.informationCompleteness < 65;
      return true;
    });
  }, [adminProperties, queueFilter]);

  const handleAction = async (id: string, status: ListingStatus) => {
    await updateAdminListingStatus(id, status, noteByProp[id] || '');
    await loadOverview();
  };

  return (
    <div className="space-y-8">
      {/* Honest Rule-Based Disclaimer */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <span>
          Preliminary rule-based review system: Flags highlight missing photos,
          incomplete address/pricing, duplicate phone/image references, or rent
          outliers for human moderator inspection. This tool does not prove
          fraud or guarantee listing authenticity.
        </span>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Listings', val: stats.totalListings },
          { label: 'Pending Review', val: stats.pendingReview },
          { label: 'With Review Flags', val: stats.flaggedListings },
          { label: 'Registered Accounts', val: stats.registeredUsers },
          { label: 'Move-In Records', val: stats.moveInRecords },
        ].map((s) => (
          <div
            key={s.label}
            className="surface-card rounded-2xl p-4"
          >
            <span className="text-xs text-slate-500">{s.label}</span>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {s.val}
            </p>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
        {(
          [
            { id: 'all', label: 'All Listings' },
            { id: 'pending', label: 'Pending Review' },
            { id: 'flagged', label: 'Flagged' },
            { id: 'duplicates', label: 'Duplicate Flags' },
            { id: 'incomplete', label: 'Incomplete (<65%)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setQueueFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              queueFilter === tab.id
                ? 'bg-[#29101b] text-[#fff6f8] border border-[#5e2239] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-48 surface-card rounded-2xl" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Moderation Queue */}
          <div className="lg:col-span-8 space-y-4">
            {filteredQueue.length === 0 ? (
              <div className="surface-card rounded-2xl p-8 text-center text-sm text-slate-600">
                No listings match this moderation filter.
              </div>
            ) : (
              filteredQueue.map((prop) => (
                <article
                  key={prop.propertyId}
                  className="surface-card rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <div className="text-xs text-slate-500">
                        {prop.isSampleDemo ? 'Sample Demo' : 'User Submitted'} ·{' '}
                        Status:{' '}
                        <strong className="text-slate-900">
                          {prop.listingStatus.replace('_', ' ')}
                        </strong>{' '}
                        · Info {prop.informationCompleteness}%
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          navigate({
                            name: 'property',
                            propertyId: prop.propertyId,
                          })
                        }
                        className="text-base font-semibold text-slate-900 hover:text-teal-800 text-left mt-0.5 cursor-pointer"
                      >
                        {prop.propertyName}
                      </button>
                      <p className="text-xs text-slate-600">
                        Owner: {prop.ownerName} ({prop.ownerPhone || 'No phone'}) ·{' '}
                        {prop.locality}, {prop.city} · Rent{' '}
                        <span className="font-mono tabular-nums">
                          {formatINR(prop.monthlyRent.amount)}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Rule-Based Flags */}
                  {prop.flags.length === 0 ? (
                    <div className="flex items-center gap-1.5 text-xs text-teal-800">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>No automated rule-based flags triggered</span>
                    </div>
                  ) : (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2">
                      <div className="text-xs font-semibold text-slate-900">
                        Informational Review Flags ({prop.flags.length})
                      </div>
                      <ul className="space-y-1.5">
                        {prop.flags.map((flag) => (
                          <li key={flag.code} className="text-xs text-slate-700">
                            <strong
                              className={
                                flag.severity === 'high'
                                  ? 'text-red-800'
                                  : flag.severity === 'medium'
                                    ? 'text-amber-800'
                                    : 'text-slate-800'
                              }
                            >
                              [{flag.severity.toUpperCase()}] {flag.title}:
                            </strong>{' '}
                            {flag.detail}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Moderator Controls */}
                  <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={noteByProp[prop.propertyId] ?? prop.reviewNote ?? ''}
                      onChange={(e) =>
                        setNoteByProp((prev) => ({
                          ...prev,
                          [prop.propertyId]: e.target.value,
                        }))
                      }
                      placeholder="Optional moderator note..."
                      className="flex-1 h-9 px-3 text-xs bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
                    />
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void handleAction(prop.propertyId, 'approved')
                        }
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleAction(
                            prop.propertyId,
                            'changes_requested',
                          )
                        }
                        className="px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg cursor-pointer"
                      >
                        Request Changes
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleAction(prop.propertyId, 'rejected')
                        }
                        className="px-3 py-1.5 text-xs font-semibold text-red-800 bg-red-100 hover:bg-red-200 rounded-lg cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>

          {/* Recent Platform Activity */}
          <aside className="lg:col-span-4 surface-card rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Platform Activity Log
            </h2>
            {activities.length === 0 ? (
              <p className="text-xs text-slate-500">No activity logged yet.</p>
            ) : (
              <ul className="space-y-3">
                {activities.slice(0, 12).map((act) => (
                  <li
                    key={act.id}
                    className="pb-2.5 border-b border-slate-100 last:border-b-0 text-xs space-y-0.5"
                  >
                    <div className="font-medium text-slate-900">
                      {act.action}
                    </div>
                    <div className="text-slate-600">
                      {act.actor} → {act.target}
                    </div>
                    <div className="text-slate-400 font-mono tabular-nums">
                      {new Date(act.timestamp).toLocaleString()}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

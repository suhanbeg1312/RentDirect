import { useMemo, useState } from 'react';
import { GitCompareArrows, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { PropertyCard } from '../components/PropertyCard.tsx';
import { useApp } from '../context/AppContext.tsx';
import {
  calculateDistanceKm,
  computeStudentMatch,
} from '../shared/housingUtils.ts';
import type {
  FoodAvailability,
  GenderPreference,
  RoomType,
} from '../shared/types.ts';

interface ExplorePageProps {
  initialQuery?: string;
  initialCollegeId?: string;
  initialMaxBudget?: number;
}

const AMENITY_OPTIONS = [
  'High-Speed Wi-Fi',
  'Study Desk & Chair',
  'RO Drinking Water',
  'Power Backup',
  'Air Conditioning',
  'Washing Machine',
  'Attached Washroom',
  'CCTV Security',
];

export function ExplorePage({
  initialQuery = '',
  initialCollegeId,
  initialMaxBudget,
}: ExplorePageProps) {
  const {
    properties,
    colleges,
    selectedCollegeId,
    setSelectedCollegeId,
    studentPrefs,
    compareIds,
    navigate,
    loading,
    error,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [minRent, setMinRent] = useState<string>('');
  const [maxRent, setMaxRent] = useState<string>(
    initialMaxBudget ? String(initialMaxBudget) : '',
  );
  const [roomType, setRoomType] = useState<RoomType | 'all'>('all');
  const [foodFilter, setFoodFilter] = useState<FoodAvailability | 'all'>('all');
  const [genderFilter, setGenderFilter] = useState<GenderPreference | 'all'>('all');
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [onlyWithTour, setOnlyWithTour] = useState(false);
  const [sortBy, setSortBy] = useState<
    'match_desc' | 'rent_asc' | 'rent_desc' | 'distance_asc' | 'completeness_desc'
  >('match_desc');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  if (initialCollegeId && initialCollegeId !== selectedCollegeId) {
    setSelectedCollegeId(initialCollegeId);
  }

  const activeCollege = colleges.find((c) => c.id === selectedCollegeId);

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity)
        ? prev.filter((a) => a !== amenity)
        : [...prev, amenity],
    );
  };

  const resetFilters = () => {
    setSearchQuery('');
    setMinRent('');
    setMaxRent('');
    setRoomType('all');
    setFoodFilter('all');
    setGenderFilter('all');
    setSelectedAmenities([]);
    setOnlyWithTour(false);
    setSortBy('completeness_desc');
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minVal = minRent ? Number(minRent) : null;
    const maxVal = maxRent ? Number(maxRent) : null;

    const approvedOrVisible = properties.filter(
      (p) => p.listingStatus === 'approved',
    );

    const matched = approvedOrVisible.filter((p) => {
      if (q) {
        const hay = `${p.propertyName} ${p.city} ${p.locality} ${p.address}`.toLowerCase();
        const collegeMatches =
          activeCollege &&
          `${activeCollege.name} ${activeCollege.city} ${activeCollege.locality}`
            .toLowerCase()
            .includes(q) &&
          p.city.toLowerCase() === activeCollege.city.toLowerCase();
        if (!hay.includes(q) && !collegeMatches) return false;
      }

      const rent = p.monthlyRent.amount;
      if (minVal !== null && (rent === null || rent < minVal)) return false;
      if (maxVal !== null && (rent === null || rent > maxVal)) return false;

      if (roomType !== 'all' && p.roomType !== roomType) return false;
      if (foodFilter !== 'all' && p.foodAvailability !== foodFilter) return false;
      if (genderFilter !== 'all' && p.genderPreference !== genderFilter) {
        return false;
      }

      if (
        selectedAmenities.length > 0 &&
        !selectedAmenities.every((a) => p.amenities.includes(a))
      ) {
        return false;
      }

      if (onlyWithTour && p.panoramaImages.length === 0) return false;

      return true;
    });

    const withMatch = matched.map((p) => ({
      property: p,
      matchPercentage: computeStudentMatch(
        p,
        {
          ...studentPrefs,
          collegeId: selectedCollegeId,
          monthlyBudget: maxVal ?? studentPrefs.monthlyBudget,
        },
        colleges,
      ).matchPercentage,
    }));

    return withMatch.sort((a, b) => {
      if (sortBy === 'match_desc') {
        return b.matchPercentage - a.matchPercentage;
      }
      if (sortBy === 'rent_asc') {
        return (
          (a.property.monthlyRent.amount ?? 999999) -
          (b.property.monthlyRent.amount ?? 999999)
        );
      }
      if (sortBy === 'rent_desc') {
        return (
          (b.property.monthlyRent.amount ?? -1) -
          (a.property.monthlyRent.amount ?? -1)
        );
      }
      if (sortBy === 'distance_asc' && activeCollege) {
        const dA =
          calculateDistanceKm(
            a.property.latitude,
            a.property.longitude,
            activeCollege.latitude,
            activeCollege.longitude,
          ) ?? 9999;
        const dB =
          calculateDistanceKm(
            b.property.latitude,
            b.property.longitude,
            activeCollege.latitude,
            activeCollege.longitude,
          ) ?? 9999;
        return dA - dB;
      }
      return (
        b.property.informationCompleteness - a.property.informationCompleteness
      );
    });
  }, [
    properties,
    searchQuery,
    minRent,
    maxRent,
    roomType,
    foodFilter,
    genderFilter,
    selectedAmenities,
    onlyWithTour,
    sortBy,
    activeCollege,
    studentPrefs,
    selectedCollegeId,
    colleges,
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Header & College Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-semibold text-slate-900 tracking-tight">
            Explore Student Accommodations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Filter by budget, room occupancy, meal availability, amenities, and
            distance to your campus.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="space-y-1">
            <label
              htmlFor="explore-college-select"
              className="block text-xs font-medium text-slate-600"
            >
              Reference Campus for Distance
            </label>
            <select
              id="explore-college-select"
              value={selectedCollegeId}
              onChange={(e) => setSelectedCollegeId(e.target.value)}
              className="h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:border-teal-400"
            >
              {colleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortName} ({c.city})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowFiltersMobile((v) => !v)}
            className="lg:hidden mt-5 inline-flex items-center gap-2 h-10 px-3.5 text-sm font-medium bg-[#1e0e15] text-slate-800 border border-slate-300 rounded-xl"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>
        </div>
      </div>

      {/* Main Split: Sidebar Filters + Results Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside
          className={`lg:col-span-3 surface-card rounded-2xl p-5 space-y-5 ${
            showFiltersMobile ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Filters</h2>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-800 hover:text-teal-900 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Search */}
          <div className="space-y-1.5">
            <label
              htmlFor="filter-search"
              className="block text-xs font-medium text-slate-700"
            >
              City, Locality, or Property
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                id="filter-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Greater Noida, Delhi..."
                className="w-full h-10 pl-9 pr-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
          </div>

          {/* Rent Range */}
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-slate-700">
              Monthly Rent Range (INR)
            </span>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={minRent}
                onChange={(e) => setMinRent(e.target.value)}
                placeholder="Min ₹"
                aria-label="Minimum monthly rent"
                className="h-10 px-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
              <input
                type="number"
                min={0}
                value={maxRent}
                onChange={(e) => setMaxRent(e.target.value)}
                placeholder="Max ₹"
                aria-label="Maximum monthly rent"
                className="h-10 px-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
          </div>

          {/* Room Type */}
          <div className="space-y-1.5">
            <label
              htmlFor="filter-room"
              className="block text-xs font-medium text-slate-700"
            >
              Room Type
            </label>
            <select
              id="filter-room"
              value={roomType}
              onChange={(e) => setRoomType(e.target.value as RoomType | 'all')}
              className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
            >
              <option value="all">All room types</option>
              <option value="Single Occupancy">Single Occupancy</option>
              <option value="Twin Sharing">Twin Sharing</option>
              <option value="Triple Sharing">Triple Sharing</option>
              <option value="Studio Room">Studio Room</option>
            </select>
          </div>

          {/* Food Availability */}
          <div className="space-y-1.5">
            <label
              htmlFor="filter-food"
              className="block text-xs font-medium text-slate-700"
            >
              Food Availability
            </label>
            <select
              id="filter-food"
              value={foodFilter}
              onChange={(e) =>
                setFoodFilter(e.target.value as FoodAvailability | 'all')
              }
              className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
            >
              <option value="all">Any food arrangement</option>
              <option value="Included (3 Meals)">Included (3 Meals)</option>
              <option value="Optional Meal Plan">Optional Meal Plan</option>
              <option value="Shared Kitchen Only">Shared Kitchen Only</option>
              <option value="Not Included">Not Included</option>
            </select>
          </div>

          {/* Gender Preference */}
          <div className="space-y-1.5">
            <label
              htmlFor="filter-gender"
              className="block text-xs font-medium text-slate-700"
            >
              Accommodation Preference
            </label>
            <select
              id="filter-gender"
              value={genderFilter}
              onChange={(e) =>
                setGenderFilter(e.target.value as GenderPreference | 'all')
              }
              className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
            >
              <option value="all">All preferences</option>
              <option value="Co-ed">Co-ed</option>
              <option value="Boys">Boys</option>
              <option value="Girls">Girls</option>
            </select>
          </div>

          {/* 360 Virtual Tour toggle */}
          <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={onlyWithTour}
              onChange={(e) => setOnlyWithTour(e.target.checked)}
              className="w-4 h-4 accent-teal-400 rounded"
            />
            <span>Has 360° Virtual Tour</span>
          </label>

          {/* Amenities */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <span className="block text-xs font-medium text-slate-700">
              Amenities
            </span>
            <div className="space-y-1.5">
              {AMENITY_OPTIONS.map((amenity) => (
                <label
                  key={amenity}
                  className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedAmenities.includes(amenity)}
                    onChange={() => toggleAmenity(amenity)}
                    className="w-3.5 h-3.5 accent-teal-400 rounded"
                  />
                  <span>{amenity}</span>
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* Results Area */}
        <div className="lg:col-span-9 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 surface-card rounded-2xl px-5 py-3.5">
            <span className="text-sm text-slate-700 tabular-nums">
              Showing <strong>{filtered.length}</strong> listing
              {filtered.length === 1 ? '' : 's'}
            </span>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate({ name: 'match' })}
                className="text-xs font-semibold text-teal-800 hover:text-teal-900 cursor-pointer"
              >
                Tune Match Preferences →
              </button>

              {compareIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => navigate({ name: 'compare' })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#170a0d] bg-teal-300 hover:bg-teal-200 rounded-xl transition-colors cursor-pointer"
                >
                  <GitCompareArrows className="w-3.5 h-3.5" />
                  <span>Compare ({compareIds.length}/4)</span>
                </button>
              )}

              <select
                aria-label="Sort listings"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as
                      | 'match_desc'
                      | 'rent_asc'
                      | 'rent_desc'
                      | 'distance_asc'
                      | 'completeness_desc',
                  )
                }
                className="h-9 px-3 text-xs font-medium bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:border-teal-400"
              >
                <option value="match_desc">Sort: Best Student Match</option>
                <option value="completeness_desc">Sort: Info Completeness</option>
                <option value="rent_asc">Sort: Rent (Low to High)</option>
                <option value="rent_desc">Sort: Rent (High to Low)</option>
                <option value="distance_asc">Sort: Nearest to Campus</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-96 surface-card rounded-2xl"
                />
              ))}
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-sm text-red-800">
              {error}
            </div>
          ) : filtered.length === 0 ? (
            <div className="surface-card rounded-2xl p-10 text-center space-y-3">
              <h3 className="text-base font-semibold text-slate-900">
                No listings match these filters
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Try clearing your budget ceiling or amenity checkboxes to see
                other available sample and owner-submitted accommodations.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-xl transition-colors cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filtered.map(({ property, matchPercentage }) => (
                <PropertyCard
                  key={property.propertyId}
                  property={property}
                  matchPercentage={matchPercentage}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

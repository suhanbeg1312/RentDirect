import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Calculator,
  CheckCircle2,
  Compass,
  GitCompareArrows,
  Info,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage.tsx';
import { useApp } from '../context/AppContext.tsx';
import {
  computeCompletenessDetails,
  computeStructuredCostSummary,
  computeStudentMatch,
  formatINR,
} from '../shared/housingUtils.ts';
import type { FoodAvailability, RoomType } from '../shared/types.ts';

const MATCH_AMENITIES = [
  'High-Speed Wi-Fi',
  'Study Desk & Chair',
  'RO Drinking Water',
  'Power Backup',
  'Air Conditioning',
  'Washing Machine',
  'Attached Washroom',
  'CCTV Security',
];

const BUDGET_PRESETS = [8000, 10000, 12000, 15000, 18000];

export function MatchPage() {
  const {
    properties,
    colleges,
    studentPrefs,
    setStudentPrefs,
    compareIds,
    toggleCompare,
    savedIds,
    toggleSaved,
    openTour,
    navigate,
  } = useApp();

  const [includeUnreviewed, setIncludeUnreviewed] = useState(false);

  const toggleAmenity = (amenity: string) => {
    setStudentPrefs((prev) => ({
      ...prev,
      requiredAmenities: prev.requiredAmenities.includes(amenity)
        ? prev.requiredAmenities.filter((a) => a !== amenity)
        : [...prev.requiredAmenities, amenity],
    }));
  };

  const resetPreferences = () => {
    setStudentPrefs({
      monthlyBudget: 14000,
      collegeId: colleges[0]?.id || 'kcc-itm',
      maxDistanceKm: 3,
      foodPreference: 'any',
      roomType: 'any',
      requiredAmenities: ['High-Speed Wi-Fi', 'Study Desk & Chair'],
    });
  };

  const rankedMatches = useMemo(() => {
    const pool = properties.filter((p) =>
      includeUnreviewed ? true : p.listingStatus === 'approved',
    );
    return pool
      .map((property) => {
        const match = computeStudentMatch(property, studentPrefs, colleges);
        const costs = computeStructuredCostSummary(property);
        const completeness = computeCompletenessDetails(property);
        return { property, match, costs, completeness };
      })
      .sort((a, b) => {
        if (b.match.matchPercentage !== a.match.matchPercentage) {
          return b.match.matchPercentage - a.match.matchPercentage;
        }
        return b.completeness.score - a.completeness.score;
      });
  }, [colleges, includeUnreviewed, properties, studentPrefs]);

  const activeCollege = colleges.find((c) => c.id === studentPrefs.collegeId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-teal-800">
            Transparent Rule-Based Decision Support
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-semibold text-slate-900 tracking-tight">
            Student Housing Match Engine
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Enter your monthly budget, campus, distance limit, meal setup, and
            required amenities to see an explainable match score computed
            directly from disclosed listing data.
          </p>
        </div>

        <button
          type="button"
          onClick={resetPreferences}
          className="inline-flex items-center gap-1.5 h-10 px-3.5 text-sm font-medium text-slate-700 bg-[#1e0e15] border border-slate-300 hover:border-teal-400 rounded-xl transition-colors self-start cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Preferences</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Preference Form + Transparent Formula */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <div className="surface-card rounded-2xl p-6 space-y-5">
            <h2 className="text-base font-semibold text-slate-900">
              Your Housing Preferences
            </h2>

            {/* Preferred College */}
            <div className="space-y-1.5">
              <label
                htmlFor="match-college"
                className="block text-xs font-medium text-slate-700"
              >
                Preferred College / Campus
              </label>
              <select
                id="match-college"
                value={studentPrefs.collegeId}
                onChange={(e) =>
                  setStudentPrefs((prev) => ({
                    ...prev,
                    collegeId: e.target.value,
                  }))
                }
                className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:border-teal-400 transition-colors"
              >
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortName} ({c.city})
                  </option>
                ))}
              </select>
            </div>

            {/* Monthly Accommodation Budget */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="match-budget"
                  className="text-xs font-medium text-slate-700"
                >
                  Monthly Accommodation Budget (INR)
                </label>
                <span className="text-xs font-mono tabular-nums font-semibold text-teal-800">
                  {formatINR(studentPrefs.monthlyBudget)}
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-sm text-slate-400">
                  ₹
                </span>
                <input
                  id="match-budget"
                  type="number"
                  min={3000}
                  max={50000}
                  step={500}
                  value={studentPrefs.monthlyBudget}
                  onChange={(e) =>
                    setStudentPrefs((prev) => ({
                      ...prev,
                      monthlyBudget: Math.max(
                        1000,
                        Number(e.target.value) || 0,
                      ),
                    }))
                  }
                  className="w-full h-10 pl-7 pr-3 text-sm font-mono tabular-nums bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:border-teal-400 transition-colors"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BUDGET_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      setStudentPrefs((prev) => ({
                        ...prev,
                        monthlyBudget: preset,
                      }))
                    }
                    className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded border cursor-pointer ${
                      studentPrefs.monthlyBudget === preset
                        ? 'bg-teal-700 text-white border-teal-500'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {formatINR(preset)}
                  </button>
                ))}
              </div>
            </div>

            {/* Max Acceptable Distance */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="match-distance"
                  className="font-medium text-slate-700"
                >
                  Max Acceptable Distance
                </label>
                <span className="font-mono tabular-nums font-semibold text-teal-800">
                  {studentPrefs.maxDistanceKm} km
                </span>
              </div>
              <input
                id="match-distance"
                type="range"
                min={1}
                max={15}
                step={1}
                value={studentPrefs.maxDistanceKm}
                onChange={(e) =>
                  setStudentPrefs((prev) => ({
                    ...prev,
                    maxDistanceKm: Number(e.target.value),
                  }))
                }
                className="w-full accent-teal-400 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                <span>1 km</span>
                <span>5 km</span>
                <span>10 km</span>
                <span>15 km</span>
              </div>
            </div>

            {/* Room Type & Food */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="match-room"
                  className="block text-xs font-medium text-slate-700"
                >
                  Preferred Room Type
                </label>
                <select
                  id="match-room"
                  value={studentPrefs.roomType}
                  onChange={(e) =>
                    setStudentPrefs((prev) => ({
                      ...prev,
                      roomType: e.target.value as RoomType | 'any',
                    }))
                  }
                  className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:border-teal-400 transition-colors"
                >
                  <option value="any">Any room type</option>
                  <option value="Single Occupancy">Single Occupancy</option>
                  <option value="Twin Sharing">Twin Sharing</option>
                  <option value="Triple Sharing">Triple Sharing</option>
                  <option value="Studio Room">Studio Room</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="match-food"
                  className="block text-xs font-medium text-slate-700"
                >
                  Food Preference
                </label>
                <select
                  id="match-food"
                  value={studentPrefs.foodPreference}
                  onChange={(e) =>
                    setStudentPrefs((prev) => ({
                      ...prev,
                      foodPreference: e.target.value as
                        | FoodAvailability
                        | 'any',
                    }))
                  }
                  className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:border-teal-400 transition-colors"
                >
                  <option value="any">Any food arrangement</option>
                  <option value="Included (3 Meals)">Included (3 Meals)</option>
                  <option value="Optional Meal Plan">Optional Meal Plan</option>
                  <option value="Shared Kitchen Only">
                    Shared Kitchen Only
                  </option>
                  <option value="Not Included">Not Included</option>
                </select>
              </div>
            </div>

            {/* Required Amenities */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700">
                  Required Amenities
                </span>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  {studentPrefs.requiredAmenities.length} selected
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
                {MATCH_AMENITIES.map((amenity) => (
                  <label
                    key={amenity}
                    className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={studentPrefs.requiredAmenities.includes(amenity)}
                      onChange={() => toggleAmenity(amenity)}
                      className="w-3.5 h-3.5 accent-teal-400 rounded"
                    />
                    <span>{amenity}</span>
                  </label>
                ))}
              </div>
            </div>

            <label className="flex items-start gap-2 pt-3 border-t border-slate-100 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={includeUnreviewed}
                onChange={(e) => setIncludeUnreviewed(e.target.checked)}
                className="w-3.5 h-3.5 mt-0.5 accent-teal-400 rounded"
              />
              <span>
                Include incomplete / pending review listings to inspect missing
                data penalties
              </span>
            </label>
          </div>

          {/* Transparent Formula Card */}
          <div className="bg-teal-50/75 border border-teal-200 rounded-2xl p-5 space-y-2.5 text-xs text-slate-600">
            <div className="flex items-center gap-1.5 font-semibold text-slate-900">
              <Info className="w-4 h-4 text-teal-400 shrink-0" />
              <span>How Match Scores Are Calculated</span>
            </div>
            <p className="leading-relaxed">
              Scores use deterministic weighted rules (no random numbers or
              machine learning claims):
            </p>
            <ul className="space-y-1 font-mono text-[11px] text-slate-700">
              <li>· 35 pts: Budget vs. known monthly total</li>
              <li>· 25 pts: Distance vs. max km limit</li>
              <li>· 20 pts: Required amenities matched</li>
              <li>· 20 pts: Room type (10) + food fit (10)</li>
            </ul>
            <p className="text-[11px] text-slate-500 pt-1">
              Listings with unconfirmed utility charges or missing GPS
              coordinates receive a conservative deduction and list those gaps
              explicitly.
            </p>
          </div>
        </aside>

        {/* Right: Ranked Results */}
        <div className="lg:col-span-8 space-y-5">
          <div className="surface-card rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-700">
              Ranked <strong>{rankedMatches.length}</strong> listing
              {rankedMatches.length === 1 ? '' : 's'} for{' '}
              <strong>{activeCollege?.shortName || 'selected campus'}</strong>{' '}
              within{' '}
              <strong className="font-mono tabular-nums">
                {formatINR(studentPrefs.monthlyBudget)}/mo
              </strong>
            </div>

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
          </div>

          <div className="space-y-5">
            {rankedMatches.map(({ property, match, costs, completeness }, idx) => {
              const isCompared = compareIds.includes(property.propertyId);
              const isSaved = savedIds.includes(property.propertyId);
              const hasPanorama = property.panoramaImages.length > 0;

              return (
                <article
                  key={property.propertyId}
                  className="surface-card rounded-2xl overflow-hidden"
                >
                  <div className="p-5 sm:p-6 space-y-5">
                    {/* Top Row: Thumbnail + Title + Overall Match Percentage */}
                    <div className="flex flex-col sm:flex-row gap-5 items-start justify-between">
                      <div className="flex gap-4 items-start">
                        <div
                          onClick={() =>
                            navigate({
                              name: 'property',
                              propertyId: property.propertyId,
                            })
                          }
                          className="w-24 h-20 sm:w-28 sm:h-24 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 cursor-pointer"
                        >
                          <SafeImage
                            src={property.propertyImages[0]}
                            alt={property.propertyName}
                            fallbackTitle={property.propertyName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-teal-800">
                              #{idx + 1} Match
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {property.isSampleDemo
                                ? 'Sample Listing'
                                : 'Owner Listing'}
                            </span>
                            {property.listingStatus !== 'approved' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-amber-700 font-medium">
                                  {property.listingStatus.replace('_', ' ')}
                                </span>
                              </>
                            )}
                          </div>
                          <h3
                            onClick={() =>
                              navigate({
                                name: 'property',
                                propertyId: property.propertyId,
                              })
                            }
                            className="text-xl font-display font-semibold text-slate-900 hover:text-teal-800 transition-colors cursor-pointer"
                          >
                            {property.propertyName}
                          </h3>
                          <p className="flex items-center gap-1.5 text-xs text-slate-600">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>
                              {property.locality}, {property.city}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{property.roomType}</span>
                            <span aria-hidden="true">·</span>
                            <span>{property.foodAvailability}</span>
                          </p>
                          <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700">
                            <span>
                              Est. Monthly:{' '}
                              <strong className="font-mono tabular-nums text-slate-900">
                                {costs.estimatedMonthlyCost !== null
                                  ? formatINR(costs.estimatedMonthlyCost)
                                  : 'Incomplete'}
                              </strong>
                              {costs.hasEstimatedValues &&
                              costs.estimatedMonthlyCost !== null
                                ? ' (est.)'
                                : ''}
                            </span>
                            <span>
                              First Month + Deposit:{' '}
                              <strong className="font-mono tabular-nums text-slate-900">
                                {costs.estimatedFirstMonthCost !== null
                                  ? formatINR(costs.estimatedFirstMonthCost)
                                  : 'Incomplete'}
                              </strong>
                            </span>
                            <span>
                              Completeness:{' '}
                              <strong className="font-mono tabular-nums text-slate-900">
                                {completeness.score}%
                              </strong>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="sm:text-right shrink-0 w-full sm:w-auto flex sm:block items-center justify-between pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                        <div>
                          <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-teal-800">
                            {match.matchPercentage}%
                          </div>
                          <div className="text-xs text-slate-500">
                            Overall Match
                          </div>
                        </div>
                        <div className="w-28 h-2 bg-slate-100 rounded-full overflow-hidden sm:mt-2 sm:ml-auto">
                          <div
                            className="h-full bg-teal-400 rounded-full"
                            style={{ width: `${match.matchPercentage}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Transparent 4-Factor Compatibility Breakdown */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-100">
                      <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">
                            Budget Compatibility
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-teal-800">
                            {match.budgetCompatibility.score}/
                            {match.budgetCompatibility.maxScore} (
                            {match.budgetCompatibility.label})
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {match.budgetCompatibility.detail}
                        </p>
                      </div>

                      <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">
                            Distance Compatibility
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-teal-800">
                            {match.distanceCompatibility.score}/
                            {match.distanceCompatibility.maxScore} (
                            {match.distanceCompatibility.label})
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {match.distanceCompatibility.detail}
                        </p>
                      </div>

                      <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">
                            Amenities Compatibility
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-teal-800">
                            {match.amenitiesCompatibility.score}/
                            {match.amenitiesCompatibility.maxScore} (
                            {match.amenitiesCompatibility.percentage}%)
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {match.amenitiesCompatibility.detail}
                          {match.amenitiesCompatibility.missing.length > 0 && (
                            <span className="block text-amber-800 mt-0.5">
                              Missing:{' '}
                              {match.amenitiesCompatibility.missing.join(', ')}
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800">
                            Room &amp; Food Fit
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-teal-800">
                            {match.roomAndFoodCompatibility.score}/
                            {match.roomAndFoodCompatibility.maxScore} (
                            {match.roomAndFoodCompatibility.percentage}%)
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {match.roomAndFoodCompatibility.detail}
                        </p>
                      </div>
                    </div>

                    {/* Missing Information Disclosure */}
                    {match.missingInformation.length > 0 ? (
                      <div className="bg-amber-50/70 border border-amber-200 rounded-lg px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
                        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold">
                            Missing or unconfirmed information:{' '}
                          </span>
                          <span>{match.missingInformation.join(' · ')}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-teal-50/70 border border-teal-200 rounded-lg px-4 py-2.5 flex items-center gap-2 text-xs text-teal-900">
                        <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                        <span>
                          All major cost items, coordinates, photos, and 360°
                          tour imagery are provided for this listing.
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Connected Student Actions Footer */}
                  <div className="px-5 sm:px-6 py-3.5 bg-[#14090e] border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          navigate({
                            name: 'property',
                            propertyId: property.propertyId,
                          })
                        }
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-xl transition-colors cursor-pointer"
                      >
                        View Details &amp; Costs
                      </button>

                      {hasPanorama && (
                        <button
                          type="button"
                          onClick={() => openTour(property.propertyId)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-xl transition-colors cursor-pointer"
                        >
                          <Compass className="w-3.5 h-3.5" />
                          <span>360° Tour</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          navigate({
                            name: 'calculator',
                            propertyId: property.propertyId,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-[#1e0e15] border border-slate-200 hover:border-slate-300 rounded-xl transition-colors cursor-pointer"
                      >
                        <Calculator className="w-3.5 h-3.5" />
                        <span>Calculate Costs</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleCompare(property.propertyId)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                          isCompared
                            ? 'bg-teal-300 text-[#170a0d] border-teal-300 hover:bg-teal-200'
                            : 'bg-[#1e0e15] text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <GitCompareArrows className="w-3.5 h-3.5" />
                        <span>{isCompared ? 'Comparing' : 'Compare'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void toggleSaved(property.propertyId)}
                        aria-label={
                          isSaved ? 'Remove from saved' : 'Save property'
                        }
                        className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors cursor-pointer ${
                          isSaved
                            ? 'bg-teal-50 text-teal-800 border-teal-200'
                            : 'bg-[#1e0e15] text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="w-4 h-4" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

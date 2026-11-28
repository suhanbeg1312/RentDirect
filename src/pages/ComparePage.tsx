import { useMemo, useState } from 'react';
import { Info, Plus, RotateCcw, X } from 'lucide-react';
import { CostConfidenceText } from '../components/CostConfidenceText.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { useApp } from '../context/AppContext.tsx';
import {
  calculateDistanceKm,
  computeComparisonScore,
  formatINR,
} from '../shared/housingUtils.ts';
import type { ComparisonWeights } from '../shared/types.ts';

const DEFAULT_WEIGHTS: ComparisonWeights = {
  budget: 40,
  distance: 30,
  amenities: 20,
  completeness: 10,
};

export function ComparePage() {
  const {
    properties,
    colleges,
    selectedCollegeId,
    setSelectedCollegeId,
    compareIds,
    toggleCompare,
    clearCompare,
    navigate,
  } = useApp();

  const [weights, setWeights] = useState<ComparisonWeights>(DEFAULT_WEIGHTS);
  const [addSelection, setAddSelection] = useState('');

  const approvedProperties = useMemo(
    () => properties.filter((p) => p.listingStatus === 'approved'),
    [properties],
  );

  const comparedList = useMemo(
    () =>
      compareIds
        .map((id) => properties.find((p) => p.propertyId === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [compareIds, properties],
  );

  const availableToAdd = approvedProperties.filter(
    (p) => !compareIds.includes(p.propertyId),
  );

  const activeCollege = colleges.find((c) => c.id === selectedCollegeId);
  const totalWeight =
    weights.budget +
    weights.distance +
    weights.amenities +
    weights.completeness;

  const scoredItems = useMemo(() => {
    return comparedList.map((prop) => {
      const dist = activeCollege
        ? calculateDistanceKm(
            prop.latitude,
            prop.longitude,
            activeCollege.latitude,
            activeCollege.longitude,
          )
        : null;
      const score = computeComparisonScore(prop, dist, weights, comparedList);
      return { prop, dist, score };
    });
  }, [activeCollege, comparedList, weights]);

  const handleAddProperty = () => {
    if (!addSelection) return;
    toggleCompare(addSelection);
    setAddSelection('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-semibold text-slate-900 tracking-tight">
            PG Comparison Engine
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Compare 2 to 4 accommodations side by side across actual living
            costs, campus distance, amenities, and information completeness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Reference campus"
            value={selectedCollegeId}
            onChange={(e) => setSelectedCollegeId(e.target.value)}
            className="h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl"
          >
            {colleges.map((c) => (
              <option key={c.id} value={c.id}>
                Campus: {c.shortName}
              </option>
            ))}
          </select>

          {comparedList.length < 4 && availableToAdd.length > 0 && (
            <div className="flex items-center gap-2">
              <select
                aria-label="Add property to comparison"
                value={addSelection}
                onChange={(e) => setAddSelection(e.target.value)}
                className="h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl max-w-[220px]"
              >
                <option value="">Add PG to compare...</option>
                {availableToAdd.map((p) => (
                  <option key={p.propertyId} value={p.propertyId}>
                    {p.propertyName}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddProperty}
                disabled={!addSelection}
                className="inline-flex items-center gap-1 h-10 px-3.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 disabled:opacity-40 rounded-xl transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </button>
            </div>
          )}

          {comparedList.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="h-10 px-3.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-[#1e0e15] border border-slate-300 rounded-xl transition-colors cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Configurable Weights Panel */}
      <section className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Decision-Support Scoring Weights
            </h2>
            <p className="text-xs text-slate-500">
              Adjust priority weights (automatically normalized). Missing cost
              or coordinate data receives a conservative penalty rather than a
              high score.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setWeights(DEFAULT_WEIGHTS)}
            className="inline-flex items-center gap-1 text-xs font-medium text-teal-800 hover:text-teal-900 cursor-pointer self-start"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset (40 / 30 / 20 / 10)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-1">
          {[
            { key: 'budget' as const, label: 'Budget Weight' },
            { key: 'distance' as const, label: 'Campus Distance Weight' },
            { key: 'amenities' as const, label: 'Amenities Weight' },
            { key: 'completeness' as const, label: 'Info Completeness Weight' },
          ].map((w) => {
            const pct =
              totalWeight > 0
                ? Math.round((weights[w.key] / totalWeight) * 100)
                : 25;
            return (
              <div key={w.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor={`weight-${w.key}`}
                    className="font-medium text-slate-700"
                  >
                    {w.label}
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-teal-800">
                    {pct}%
                  </span>
                </div>
                <input
                  id={`weight-${w.key}`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={weights[w.key]}
                  onChange={(e) =>
                    setWeights((prev) => ({
                      ...prev,
                      [w.key]: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-teal-400 cursor-pointer"
                />
              </div>
            );
          })}
        </div>

        <div className="flex items-start gap-2 pt-3 border-t border-slate-100 text-xs text-slate-600">
          <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
          <span>
            Disclaimer: This weighted score is a configurable decision-support
            estimate based on your chosen priorities and available listing data
            — it is not an objective guarantee of property quality.
          </span>
        </div>
      </section>

      {/* Comparison Matrix */}
      {comparedList.length < 2 ? (
        <div className="surface-card rounded-2xl p-10 text-center space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">
            Select at least 2 properties to compare
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Currently selected: {comparedList.length}. Add another listing from
            the dropdown above or browse Explore PGs.
          </p>
          <button
            type="button"
            onClick={() => navigate({ name: 'explore' })}
            className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-xl transition-colors cursor-pointer"
          >
            Browse PGs to Compare
          </button>
        </div>
      ) : (
        <div className="surface-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-slate-200 align-top">
                  <th className="p-5 w-52 text-xs font-semibold text-slate-500 bg-slate-50">
                    Comparison Criterion
                  </th>
                  {scoredItems.map(({ prop }) => (
                    <th key={prop.propertyId} className="p-5 min-w-[220px]">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-medium text-slate-500">
                            {prop.isSampleDemo ? 'Sample Listing' : 'Owner Listing'}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleCompare(prop.propertyId)}
                            aria-label={`Remove ${prop.propertyName}`}
                            className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                          <SafeImage
                            src={prop.propertyImages[0]}
                            alt={prop.propertyName}
                            fallbackTitle={prop.propertyName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              navigate({
                                name: 'property',
                                propertyId: prop.propertyId,
                              })
                            }
                            className="text-sm font-semibold text-slate-900 hover:text-teal-800 text-left cursor-pointer"
                          >
                            {prop.propertyName}
                          </button>
                          <p className="text-xs font-normal text-slate-500 mt-0.5">
                            {prop.locality}, {prop.city}
                          </p>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                <tr className="bg-teal-50/65">
                  <td className="p-4 font-semibold text-slate-900 bg-slate-50">
                    Decision-Support Score
                  </td>
                  {scoredItems.map(({ prop, score }) => (
                    <td key={prop.propertyId} className="p-4">
                      <div className="text-xl font-bold font-mono tabular-nums text-teal-800">
                        {score.totalScore} / 100
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Budget {score.budgetScore} · Dist {score.distanceScore} ·
                        Amenities {score.amenitiesScore} · Info {score.completenessScore}
                      </div>
                      {score.hasMissingDataPenalty && (
                        <div className="text-xs text-amber-700 mt-1">
                          Missing data penalized in score
                        </div>
                      )}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-4 font-medium text-slate-700 bg-slate-50">
                    Monthly Base Rent
                  </td>
                  {scoredItems.map(({ prop }) => (
                    <td key={prop.propertyId} className="p-4">
                      <div className="font-mono tabular-nums font-semibold text-slate-900">
                        {formatINR(prop.monthlyRent.amount)}
                      </div>
                      <CostConfidenceText
                        confidence={prop.monthlyRent.confidence}
                        compact
                      />
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-4 font-medium text-slate-700 bg-slate-50">
                    Security Deposit
                  </td>
                  {scoredItems.map(({ prop }) => (
                    <td key={prop.propertyId} className="p-4">
                      <div className="font-mono tabular-nums font-semibold text-slate-900">
                        {formatINR(prop.securityDeposit.amount)}
                      </div>
                      <CostConfidenceText
                        confidence={prop.securityDeposit.confidence}
                        compact
                      />
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-4 font-medium text-slate-700 bg-slate-50">
                    Estimated Monthly Total
                  </td>
                  {scoredItems.map(({ prop, score }) => (
                    <td
                      key={prop.propertyId}
                      className="p-4 font-mono tabular-nums font-semibold text-slate-900"
                    >
                      {score.estimatedMonthlyTotal !== null
                        ? formatINR(score.estimatedMonthlyTotal)
                        : 'Incomplete'}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-4 font-medium text-slate-700 bg-slate-50">
                    Distance from Campus
                  </td>
                  {scoredItems.map(({ prop, dist }) => (
                    <td
                      key={prop.propertyId}
                      className="p-4 font-mono tabular-nums text-slate-800"
                    >
                      {dist !== null ? `${dist} km` : 'Not provided'}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-4 font-medium text-slate-700 bg-slate-50">
                    Food Availability
                  </td>
                  {scoredItems.map(({ prop }) => (
                    <td key={prop.propertyId} className="p-4 text-slate-700">
                      {prop.foodAvailability}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-4 font-medium text-slate-700 bg-slate-50">
                    Room Type &amp; Preference
                  </td>
                  {scoredItems.map(({ prop }) => (
                    <td key={prop.propertyId} className="p-4 text-slate-700">
                      {prop.roomType} · {prop.genderPreference}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-4 font-medium text-slate-700 bg-slate-50">
                    360° Virtual Tour
                  </td>
                  {scoredItems.map(({ prop }) => (
                    <td key={prop.propertyId} className="p-4 text-slate-700">
                      {prop.panoramaImages.length > 0
                        ? `Available (${prop.panoramaImages.length} scene${
                            prop.panoramaImages.length > 1 ? 's' : ''
                          })`
                        : 'Not uploaded'}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-4 font-medium text-slate-700 bg-slate-50">
                    Listing Info Completeness
                  </td>
                  {scoredItems.map(({ prop }) => (
                    <td
                      key={prop.propertyId}
                      className="p-4 font-mono tabular-nums text-slate-800"
                    >
                      {prop.informationCompleteness}%
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="p-4 font-medium text-slate-700 bg-slate-50">
                    Amenities
                  </td>
                  {scoredItems.map(({ prop }) => (
                    <td key={prop.propertyId} className="p-4 text-xs text-slate-600 leading-relaxed">
                      {prop.amenities.length > 0
                        ? prop.amenities.join(' · ')
                        : 'Not listed'}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

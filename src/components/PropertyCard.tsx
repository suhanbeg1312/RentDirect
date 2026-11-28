import {
  Bookmark,
  BookmarkCheck,
  Compass,
  GitCompareArrows,
  MapPin,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  calculateDistanceKm,
  estimatePropertyMonthlyTotal,
  formatINR,
} from '../shared/housingUtils.ts';
import type { PublicPropertyListing } from '../shared/types.ts';
import { CostConfidenceText } from './CostConfidenceText.tsx';
import { SafeImage } from './SafeImage.tsx';

interface PropertyCardProps {
  property: PublicPropertyListing;
  onOpenTour?: (propertyId: string) => void;
  matchPercentage?: number;
}

export function PropertyCard({
  property,
  onOpenTour,
  matchPercentage,
}: PropertyCardProps) {
  const {
    navigate,
    colleges,
    selectedCollegeId,
    compareIds,
    toggleCompare,
    savedIds,
    toggleSaved,
    openTour,
  } = useApp();

  const selectedCollege = colleges.find((c) => c.id === selectedCollegeId);
  const distanceKm = selectedCollege
    ? calculateDistanceKm(
        property.latitude,
        property.longitude,
        selectedCollege.latitude,
        selectedCollege.longitude,
      )
    : null;

  const isCompared = compareIds.includes(property.propertyId);
  const isSaved = savedIds.includes(property.propertyId);
  const hasPanorama = property.panoramaImages.length > 0;
  const est = estimatePropertyMonthlyTotal(property);

  return (
    <article className="surface-card-interactive rounded-2xl overflow-hidden flex flex-col justify-between">
      <div>
        <div
          onClick={() =>
            navigate({ name: 'property', propertyId: property.propertyId })
          }
          className="relative aspect-[4/3] bg-slate-100 overflow-hidden cursor-pointer group"
        >
          <SafeImage
            src={property.propertyImages[0]}
            alt={`${property.propertyName} in ${property.locality}`}
            fallbackTitle={property.propertyName}
            className="w-full h-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
          />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent pointer-events-none" />
          <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-xs font-medium text-white">
            <span className="truncate">
              {property.isSampleDemo ? 'Sample Listing' : 'Owner Submitted'}
            </span>
            <span className="tabular-nums shrink-0">
              {property.informationCompleteness}% info complete
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-3.5">
          {/* Unboxed zero-pill metadata line */}
          <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
            {matchPercentage !== undefined && (
              <>
                <span className="font-semibold text-teal-800 font-mono tabular-nums">
                  {matchPercentage}% match
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{property.roomType}</span>
            <span aria-hidden="true">·</span>
            <span>{property.genderPreference}</span>
            <span aria-hidden="true">·</span>
            <span>{property.foodAvailability}</span>
          </div>

          <div>
            <h3
              onClick={() =>
                navigate({ name: 'property', propertyId: property.propertyId })
              }
              className="text-xl font-semibold text-slate-900 leading-snug tracking-[-0.015em] cursor-pointer hover:text-teal-800 transition-colors"
            >
              {property.propertyName}
            </h3>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">
                {property.locality}, {property.city}
              </span>
            </p>
          </div>

          {/* Pricing & Cost Confidence */}
          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs text-slate-500">Monthly Rent</span>
                <CostConfidenceText
                  confidence={property.monthlyRent.confidence}
                  compact
                />
              </div>
              <p className="mt-0.5 text-lg font-bold text-slate-900 tabular-nums font-mono">
                {formatINR(property.monthlyRent.amount)}
              </p>
            </div>
            <div>
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs text-slate-500">Deposit</span>
                <CostConfidenceText
                  confidence={property.securityDeposit.confidence}
                  compact
                />
              </div>
              <p className="mt-0.5 text-base font-semibold text-slate-800 tabular-nums font-mono">
                {formatINR(property.securityDeposit.amount)}
              </p>
            </div>
          </div>

          <div className="text-xs text-slate-600 flex items-center justify-between gap-2 pt-1">
            <span>
              Est. Monthly Total:{' '}
              <strong className="text-slate-900 font-mono tabular-nums">
                {est.total !== null ? formatINR(est.total) : 'Incomplete'}
              </strong>
              {est.hasMissingItems && est.total !== null ? ' (partial)' : ''}
            </span>
            {selectedCollege && (
              <span className="text-slate-500 tabular-nums shrink-0">
                {distanceKm !== null
                  ? `${distanceKm} km to ${selectedCollege.shortName.split(',')[0]}`
                  : 'Distance unavailable'}
              </span>
            )}
          </div>

          {/* Amenities summary */}
          <p className="text-xs text-slate-500 line-clamp-1">
            {property.amenities.length > 0
              ? property.amenities.slice(0, 4).join(' · ')
              : 'Amenities not listed'}
          </p>
        </div>
      </div>

      {/* Action Footer */}
      <div className="px-5 py-3.5 bg-[#14090e] border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() =>
            navigate({ name: 'property', propertyId: property.propertyId })
          }
          className="px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          View Details
        </button>

        <div className="flex items-center gap-1.5">
          {hasPanorama && (
            <button
              type="button"
              onClick={() =>
                onOpenTour
                  ? onOpenTour(property.propertyId)
                  : openTour(property.propertyId)
              }
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Open 360° Virtual Tour"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>360° Tour</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => toggleCompare(property.propertyId)}
            aria-pressed={isCompared}
            className={`inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
            aria-label={isSaved ? 'Remove from saved' : 'Save property'}
            aria-pressed={isSaved}
            className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors cursor-pointer ${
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
}

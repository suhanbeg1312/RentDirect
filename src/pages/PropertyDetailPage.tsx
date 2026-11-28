import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calculator,
  CheckCircle2,
  Compass,
  Copy,
  FileCheck2,
  GitCompareArrows,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  Star,
} from 'lucide-react';
import { CostConfidenceText } from '../components/CostConfidenceText.tsx';
import { LocationMap } from '../components/LocationMap.tsx';
import { PanoramaViewer } from '../components/PanoramaViewer.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { useApp } from '../context/AppContext.tsx';
import {
  calculateDistanceKm,
  computeCompletenessDetails,
  computeStructuredCostSummary,
  computeStudentMatch,
  formatINR,
} from '../shared/housingUtils.ts';
import type { PublicPropertyListing, ReviewFeedback } from '../shared/types.ts';

interface PropertyDetailPageProps {
  propertyId: string;
}

export function PropertyDetailPage({ propertyId }: PropertyDetailPageProps) {
  const {
    navigate,
    user,
    token,
    colleges,
    facilities,
    selectedCollegeId,
    setSelectedCollegeId,
    studentPrefs,
    compareIds,
    toggleCompare,
    savedIds,
    toggleSaved,
    recordViewed,
    apiFetch,
    showToast,
  } = useApp();

  const [property, setProperty] = useState<PublicPropertyListing | null>(null);
  const [reviews, setReviews] = useState<ReviewFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // New feedback form
  const [rating, setRating] = useState('4.5');
  const [stayDuration, setStayDuration] = useState('1 Semester');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await apiFetch<{
          property: PublicPropertyListing;
          reviews: ReviewFeedback[];
        }>(`/api/properties/${propertyId}`);
        if (!active) return;
        setProperty(res.property);
        setReviews(res.reviews || []);
        setActiveImageIdx(0);
        void recordViewed(propertyId);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load listing.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [apiFetch, propertyId, recordViewed, token]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-8 w-48 bg-slate-200/70 rounded-xl" />
        <div className="h-96 surface-card rounded-2xl" />
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">
          Listing Unavailable
        </h1>
        <p className="text-sm text-slate-600">{error || 'Property not found.'}</p>
        <button
          type="button"
          onClick={() => navigate({ name: 'explore' })}
          className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 rounded-lg cursor-pointer"
        >
          Back to Explore PGs
        </button>
      </div>
    );
  }

  const activeCollege = colleges.find((c) => c.id === selectedCollegeId);
  const distanceKm = activeCollege
    ? calculateDistanceKm(
        property.latitude,
        property.longitude,
        activeCollege.latitude,
        activeCollege.longitude,
      )
    : null;
  const costSummary = computeStructuredCostSummary(property);
  const completenessReport = computeCompletenessDetails(property);
  const matchResult = computeStudentMatch(property, studentPrefs, colleges);
  const isSaved = savedIds.includes(property.propertyId);
  const isCompared = compareIds.includes(property.propertyId);

  const handleCopyOwnerPhone = () => {
    if (navigator.clipboard && property.ownerPhone) {
      void navigator.clipboard.writeText(property.ownerPhone);
      showToast('Owner phone number copied');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      navigate({ name: 'auth', mode: 'login' });
      return;
    }
    try {
      setSubmittingReview(true);
      const res = await apiFetch<{ review: ReviewFeedback }>(
        `/api/properties/${property.propertyId}/reviews`,
        {
          method: 'POST',
          body: JSON.stringify({
            rating: Number(rating),
            stayDuration,
            comment,
          }),
        },
      );
      setReviews((prev) => [res.review, ...prev]);
      setComment('');
      showToast('Feedback submitted');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to post review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const statusLabelMap: Record<PublicPropertyListing['listingStatus'], string> = {
    approved: property.isSampleDemo
      ? 'Sample Demo Listing (Approved for preview)'
      : 'Moderator Reviewed — Approved',
    pending_review: 'Pending Human Review',
    changes_requested: 'Changes Requested by Moderator',
    rejected: 'Not Approved for Public Listing',
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Top Breadcrumb & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate({ name: 'explore' })}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Explore PGs</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleCompare(property.propertyId)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
              isCompared
                ? 'bg-teal-300 text-[#170a0d] border-teal-300 hover:bg-teal-200'
                : 'bg-[#1e0e15] text-slate-700 border-slate-300 hover:border-slate-400'
            }`}
          >
            <GitCompareArrows className="w-4 h-4" />
            <span>{isCompared ? 'In Comparison' : 'Add to Compare'}</span>
          </button>

          <button
            type="button"
            onClick={() => void toggleSaved(property.propertyId)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
              isSaved
                ? 'bg-teal-50 text-teal-800 border-teal-200'
                : 'bg-[#1e0e15] text-slate-700 border-slate-300 hover:border-slate-400'
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="w-4 h-4" />
            ) : (
              <Bookmark className="w-4 h-4" />
            )}
            <span>{isSaved ? 'Saved' : 'Save Listing'}</span>
          </button>

          {property.panoramaImages.length > 0 && (
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById('virtual-tour-section')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-xl transition-colors cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              <span>360° Virtual Tour</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              navigate({ name: 'calculator', propertyId: property.propertyId })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-xl transition-colors cursor-pointer"
          >
            <Calculator className="w-4 h-4" />
            <span>Open in Cost Calculator</span>
          </button>
        </div>
      </div>

      {/* Main Heading & Summary Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Photos + Info */}
        <div className="lg:col-span-8 space-y-8">
          {/* Gallery */}
          <div className="space-y-3">
            <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm">
              <SafeImage
                src={property.propertyImages[activeImageIdx]}
                alt={`${property.propertyName} view ${activeImageIdx + 1}`}
                fallbackTitle={property.propertyName}
                className="w-full h-full object-cover"
              />
            </div>
            {property.propertyImages.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {property.propertyImages.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`w-24 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-opacity cursor-pointer ${
                      idx === activeImageIdx
                        ? 'border-teal-400'
                        : 'border-slate-200 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={img}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Core Description */}
          <div className="surface-card rounded-2xl p-6 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{property.isSampleDemo ? 'Sample Demo Listing' : 'Owner-Provided Listing'}</span>
              <span aria-hidden="true">·</span>
              <span>{property.roomType}</span>
              <span aria-hidden="true">·</span>
              <span>{property.genderPreference}</span>
              <span aria-hidden="true">·</span>
              <span>{property.foodAvailability}</span>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-display font-semibold text-slate-900 tracking-tight">
                {property.propertyName}
              </h1>
              <p className="mt-1.5 flex items-start gap-1.5 text-sm text-slate-600">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  {property.address || `${property.locality}, ${property.city}`}
                </span>
              </p>
            </div>

            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              {property.description || 'No detailed description provided by owner.'}
            </p>

            {/* Amenities & Rules */}
            <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 mb-2">
                  Available Amenities
                </h2>
                {property.amenities.length === 0 ? (
                  <p className="text-xs text-slate-500">Not listed</p>
                ) : (
                  <ul className="grid grid-cols-1 gap-1.5 text-sm text-slate-700">
                    {property.amenities.map((a) => (
                      <li key={a} className="flex items-center gap-2">
                        <span className="text-teal-400 font-bold">·</span>
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h2 className="text-sm font-semibold text-slate-900 mb-2">
                  Rules &amp; Terms (Owner Stated)
                </h2>
                {property.rules.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No house rules stated. Confirm notice period and guest terms before move-in.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {property.rules.map((r) => (
                      <li key={r} className="flex items-start gap-2">
                        <span className="text-slate-400 font-bold">·</span>
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* Total Cost Transparency Breakdown */}
          <div className="surface-card rounded-2xl p-6 sm:p-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-display font-semibold text-slate-900">
                  Total Cost Transparency Breakdown
                </h2>
                <p className="text-xs text-slate-500">
                  Separates monthly recurring charges, one-time fees, refundable
                  deposit, and unknown charges. Missing fees are never shown as ₹0.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  navigate({ name: 'calculator', propertyId: property.propertyId })
                }
                className="text-xs font-semibold text-teal-800 hover:text-teal-900 cursor-pointer self-start"
              >
                Customize in Cost Calculator →
              </button>
            </div>

            {/* Summary KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div>
                <span className="text-xs text-slate-500">
                  Estimated Monthly Cost
                </span>
                <p className="text-xl font-bold font-mono tabular-nums text-teal-800 mt-0.5">
                  {costSummary.estimatedMonthlyCost !== null
                    ? formatINR(costSummary.estimatedMonthlyCost)
                    : 'Incomplete'}
                </p>
                <span className="text-[11px] text-slate-500">
                  {costSummary.hasEstimatedValues
                    ? 'Includes owner estimates'
                    : 'Confirmed recurring items'}
                  {costSummary.hasUnknownCharges ? ' · Partial' : ''}
                </span>
              </div>

              <div>
                <span className="text-xs text-slate-500">
                  Refundable Security Deposit
                </span>
                <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                  {formatINR(costSummary.refundableDeposit.amount)}
                </p>
                <CostConfidenceText
                  confidence={costSummary.refundableDeposit.confidence}
                  compact
                />
              </div>

              <div>
                <span className="text-xs text-slate-500">
                  Estimated First-Month Total
                </span>
                <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                  {costSummary.estimatedFirstMonthCost !== null
                    ? formatINR(costSummary.estimatedFirstMonthCost)
                    : 'Incomplete'}
                </p>
                <span className="text-[11px] text-slate-500">
                  Month 1 recurring + refundable deposit
                </span>
              </div>
            </div>

            {/* 1. Monthly Recurring Expenses */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                1. Monthly Recurring Expenses
              </h3>
              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="py-2.5 px-4">Expense Item</th>
                      <th className="py-2.5 px-4">Confidence</th>
                      <th className="py-2.5 px-4 text-right">Amount / mo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {costSummary.monthlyRecurringItems.map((row) => (
                      <tr key={row.label}>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">
                            {row.label}
                          </div>
                          {row.item.note && (
                            <div className="text-xs text-slate-500">
                              {row.item.note}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <CostConfidenceText confidence={row.item.confidence} />
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {formatINR(row.item.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 2. One-Time Expenses & 3. Refundable Security Deposit */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border border-slate-200 rounded-lg p-4 space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  2. One-Time Expenses
                </h3>
                {costSummary.oneTimeItems.map((item) => (
                  <div key={item.label} className="text-xs text-slate-700 space-y-1">
                    <div className="flex items-center justify-between font-medium text-slate-900">
                      <span>{item.label}</span>
                      <span className="font-mono tabular-nums">
                        {item.amount !== null ? formatINR(item.amount) : '₹0 (Platform)'}
                      </span>
                    </div>
                    <p className="text-slate-500 leading-relaxed">{item.note}</p>
                  </div>
                ))}
              </div>

              <div className="border border-slate-200 rounded-lg p-4 space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  3. Refundable Security Deposit
                </h3>
                <div className="flex items-center justify-between">
                  <CostConfidenceText
                    confidence={costSummary.refundableDeposit.confidence}
                  />
                  <span className="text-base font-bold font-mono tabular-nums text-slate-900">
                    {formatINR(costSummary.refundableDeposit.amount)}
                  </span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {costSummary.refundableDeposit.note ||
                    'Refundable upon move-out subject to documented room condition.'}
                </p>
              </div>
            </div>

            {/* 4. Unknown or Unconfirmed Charges */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                4. Unknown or Unconfirmed Charges
              </h3>
              {costSummary.unknownOrUnconfirmedItems.length === 0 ? (
                <div className="bg-teal-50/75 border border-teal-200 rounded-lg px-4 py-3 flex items-center gap-2 text-xs text-teal-900">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>
                    All standard housing expense categories are disclosed with
                    confirmed or estimated figures.
                  </span>
                </div>
              ) : (
                <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      The following charges are not provided (never assumed to be ₹0):
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-amber-900">
                    {costSummary.unknownOrUnconfirmedItems.map((unk) => (
                      <li key={unk.label}>
                        <strong>{unk.label}:</strong> {unk.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* 360 Virtual Tour Section */}
          <div className="surface-card rounded-2xl p-6 sm:p-7">
            <PanoramaViewer
              scenes={property.panoramaImages}
              propertyName={property.propertyName}
            />
          </div>

          {/* Location Intelligence Section */}
          <div className="surface-card rounded-2xl p-6 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                Compare distance against campus:
              </span>
              <select
                aria-label="Select campus for distance"
                value={selectedCollegeId}
                onChange={(e) => setSelectedCollegeId(e.target.value)}
                className="h-9 px-3 text-xs bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl"
              >
                {colleges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortName}
                  </option>
                ))}
              </select>
            </div>
            <LocationMap
              propertyName={property.propertyName}
              address={property.address}
              latitude={property.latitude}
              longitude={property.longitude}
              college={activeCollege}
              facilities={facilities}
            />
          </div>

          {/* Feedback & Reviews */}
          <div className="surface-card rounded-2xl p-6 sm:p-7 space-y-6">
            <div>
              <h2 className="text-xl font-display font-semibold text-slate-900">
                Student Feedback &amp; Notes
              </h2>
              <p className="text-xs text-slate-500">
                Sample feedback entries are clearly labelled; signed-in students
                can add real post-visit observations.
              </p>
            </div>

            {reviews.length === 0 ? (
              <p className="text-sm text-slate-600">
                No student feedback submitted for this property yet.
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="border border-slate-200 rounded-lg p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {rev.authorName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800 font-mono tabular-nums">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        {rev.rating.toFixed(1)}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {rev.stayDuration} ·{' '}
                      {rev.isSampleDemo ? 'Sample Demo Feedback' : 'User Submitted'}
                    </div>
                    <p className="text-sm text-slate-700 pt-1">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleReviewSubmit}
              className="pt-4 border-t border-slate-100 space-y-3"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                Add Visit or Stay Feedback
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-xl"
                >
                  <option value="5">5.0 — Accurate &amp; transparent</option>
                  <option value="4.5">4.5 — Good overall</option>
                  <option value="4">4.0 — Solid option</option>
                  <option value="3">3.0 — Average / minor gaps</option>
                  <option value="2">2.0 — Concerns found</option>
                </select>
                <input
                  type="text"
                  value={stayDuration}
                  onChange={(e) => setStayDuration(e.target.value)}
                  placeholder="Stay duration or visit note"
                  className="h-10 px-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl"
                />
              </div>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={
                  user
                    ? 'Share observations on cost accuracy, water/Wi-Fi, or owner responsiveness...'
                    : 'Sign in to post student feedback...'
                }
                className="w-full p-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl"
              />
              <button
                type="submit"
                disabled={submittingReview || !comment.trim()}
                className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 disabled:opacity-50 rounded-xl transition-colors cursor-pointer"
              >
                {user ? 'Submit Feedback' : 'Sign In to Post Feedback'}
              </button>
            </form>
          </div>
        </div>

        {/* Right Sticky Summary Column */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          {/* Quick Cost & Campus Summary */}
          <div className="surface-card rounded-2xl p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <span className="text-xs text-slate-500">Monthly Rent</span>
                <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  {formatINR(property.monthlyRent.amount)}
                </p>
              </div>
              <CostConfidenceText confidence={property.monthlyRent.confidence} />
            </div>

            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-sm">
              <div>
                <span className="text-xs text-slate-500">Security Deposit</span>
                <p className="font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                  {formatINR(property.securityDeposit.amount)}
                </p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Campus Distance</span>
                <p className="font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                  {distanceKm !== null ? `${distanceKm} km` : 'Unavailable'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                navigate({ name: 'move-in', propertyId: property.propertyId })
              }
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-xl transition-colors cursor-pointer"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>Document Move-In Terms</span>
            </button>
          </div>

          {/* Owner Contact with Access Control */}
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Owner Contact Information
            </h2>
            <p className="text-xs text-slate-500">
              Owner: <strong className="text-slate-800">{property.ownerName}</strong>
            </p>

            {property.contactAccess === 'full' ? (
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-slate-800 font-mono tabular-nums">
                    <Phone className="w-4 h-4 text-teal-400 shrink-0" />
                    <span>{property.ownerPhone || 'Not provided'}</span>
                  </div>
                  {property.ownerPhone && (
                    <button
                      type="button"
                      onClick={handleCopyOwnerPhone}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-700 border border-slate-200 hover:border-slate-300 rounded cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 text-slate-700 break-all">
                  <Mail className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>{property.ownerEmail}</span>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex items-start gap-2 text-xs text-slate-600">
                  <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  <span>
                    Contact details are protected ({property.ownerPhone}). Sign
                    in to view full phone and email.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'auth', mode: 'login' })}
                  className="w-full py-2 px-3 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg cursor-pointer"
                >
                  Sign In to View Owner Contact
                </button>
              </div>
            )}
          </div>

          {/* Student Match Snapshot */}
          <div className="surface-card rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Your Match Snapshot
              </h2>
              <span className="text-sm font-mono tabular-nums font-bold text-teal-800">
                {matchResult.matchPercentage}%
              </span>
            </div>
            <p className="text-xs text-slate-600">
              {matchResult.budgetCompatibility.label} ·{' '}
              {matchResult.distanceCompatibility.label}
            </p>
            <button
              type="button"
              onClick={() => navigate({ name: 'match' })}
              className="text-xs font-semibold text-teal-800 hover:text-teal-900 cursor-pointer"
            >
              Adjust preferences in Match Engine →
            </button>
          </div>

          {/* Property Information Completeness Score (7-category rule-based audit) */}
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Information Completeness
              </h2>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-800">
                {completenessReport.score}% complete
              </span>
            </div>

            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-400 rounded-full"
                style={{ width: `${completenessReport.score}%` }}
              />
            </div>

            <p className="text-xs font-medium text-slate-800">
              {statusLabelMap[property.listingStatus]}
            </p>

            <ul className="space-y-2 pt-1 border-t border-slate-100">
              {completenessReport.checks.map((chk) => (
                <li
                  key={chk.category}
                  className="flex items-start justify-between gap-2 text-xs"
                >
                  <div className="flex items-start gap-2">
                    <span
                      className={`font-bold mt-0.5 ${
                        chk.passed ? 'text-teal-400' : 'text-amber-700'
                      }`}
                    >
                      {chk.passed ? '✓' : '!'}
                    </span>
                    <div>
                      <span className="font-medium text-slate-800">
                        {chk.category}
                      </span>
                      <p className="text-[11px] text-slate-500">{chk.detail}</p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 shrink-0">
                    {chk.passed ? `${chk.weight}/${chk.weight}` : `0/${chk.weight}`}
                  </span>
                </li>
              ))}
            </ul>

            <p className="text-[11px] text-slate-500 leading-relaxed pt-2 border-t border-slate-100">
              This score measures listing information completeness across 7
              fields — it does not certify physical authenticity, legal title, or
              personal safety.
            </p>

            {property.flags.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Rule-Based Review Notes ({property.flags.length})</span>
                </div>
                <ul className="space-y-1 text-xs text-slate-600">
                  {property.flags.map((flag) => (
                    <li key={flag.code}>· {flag.title}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Check, Copy, FileCheck2, ShieldAlert, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatINR } from '../shared/housingUtils.ts';
import type { MoveInPhoto, MoveInRecord } from '../shared/types.ts';

interface MoveInPageProps {
  initialPropertyId?: string;
  shareToken?: string;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas not available.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function MoveInPage({ initialPropertyId, shareToken }: MoveInPageProps) {
  const {
    user,
    token,
    properties,
    moveInRecords,
    refreshStudentData,
    apiFetch,
    navigate,
    showToast,
  } = useApp();

  // Read-only shared view state
  const [sharedRecord, setSharedRecord] = useState<MoveInRecord | null>(null);
  const [sharedError, setSharedError] = useState<string | null>(null);
  const [loadingShared, setLoadingShared] = useState(Boolean(shareToken));

  // Form state
  const initialProp = properties.find((p) => p.propertyId === initialPropertyId);
  const [selectedPropertyId, setSelectedPropertyId] = useState(
    initialPropertyId || '',
  );
  const [propertyName, setPropertyName] = useState(
    initialProp?.propertyName || '',
  );
  const [moveInDate, setMoveInDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [roomDetails, setRoomDetails] = useState('');
  const [agreedRent, setAgreedRent] = useState(
    initialProp?.monthlyRent.amount ? String(initialProp.monthlyRent.amount) : '',
  );
  const [agreedDeposit, setAgreedDeposit] = useState(
    initialProp?.securityDeposit.amount
      ? String(initialProp.securityDeposit.amount)
      : '',
  );
  const [additionalCharges, setAdditionalCharges] = useState(
    'Sub-metered electricity at ₹9/unit; 30-day move-out notice',
  );
  const [wallsAndPaint, setWallsAndPaint] = useState('Clean, no cracks');
  const [electricalAndLights, setElectricalAndLights] = useState('All sockets & fans working');
  const [plumbingAndBath, setPlumbingAndBath] = useState('No leaks');
  const [furnitureAndLocks, setFurnitureAndLocks] = useState('Desk, bed, cupboard lock intact');
  const [conditionNotes, setConditionNotes] = useState('');
  const [photographs, setPhotographs] = useState<MoveInPhoto[]>([]);
  const [consentShareWithParent, setConsentShareWithParent] = useState(true);
  const [consentShareWithOwner, setConsentShareWithOwner] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewShareToken, setPreviewShareToken] = useState<string | null>(
    shareToken || null,
  );

  useEffect(() => {
    if (!previewShareToken) {
      setLoadingShared(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        setLoadingShared(true);
        setSharedError(null);
        const res = await fetch(`/api/move-in/share/${previewShareToken}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Shared record unavailable.');
        }
        if (active) setSharedRecord(data.record);
      } catch (err) {
        if (active) {
          setSharedError(
            err instanceof Error ? err.message : 'Unable to load shared record.',
          );
        }
      } finally {
        if (active) setLoadingShared(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [previewShareToken]);

  const handleSelectProp = (id: string) => {
    setSelectedPropertyId(id);
    const found = properties.find((p) => p.propertyId === id);
    if (found) {
      setPropertyName(found.propertyName);
      if (found.monthlyRent.amount !== null) {
        setAgreedRent(String(found.monthlyRent.amount));
      }
      if (found.securityDeposit.amount !== null) {
        setAgreedDeposit(String(found.securityDeposit.amount));
      }
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4 - photographs.length);
    if (files.length === 0) return;
    try {
      const processed: MoveInPhoto[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageToDataUrl(file);
        processed.push({
          id: `${Date.now()}-${file.name}`,
          name: file.name,
          dataUrl,
        });
      }
      setPhotographs((prev) => [...prev, ...processed].slice(0, 4));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not process photo');
    }
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      showToast('Please sign in to save move-in documentation.');
      navigate({ name: 'auth', mode: 'login' });
      return;
    }
    if (!propertyName.trim() || !moveInDate) {
      showToast('Property name and move-in date are required.');
      return;
    }
    try {
      setSubmitting(true);
      await apiFetch('/api/move-in', {
        method: 'POST',
        body: JSON.stringify({
          propertyId: selectedPropertyId,
          propertyName: propertyName.trim(),
          roomDetails: roomDetails.trim(),
          moveInDate,
          agreedRent: Number(agreedRent) || 0,
          agreedDeposit: Number(agreedDeposit) || 0,
          additionalCharges: additionalCharges.trim(),
          conditionChecklist: {
            wallsAndPaint,
            electricalAndLights,
            plumbingAndBath,
            furnitureAndLocks,
          },
          conditionNotes: conditionNotes.trim(),
          photographs,
          consentShareWithParent,
          consentShareWithOwner,
        }),
      });
      await refreshStudentData();
      setRoomDetails('');
      setConditionNotes('');
      setPhotographs([]);
      showToast('Move-in record saved with timestamp');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save record');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyLink = (rec: MoveInRecord) => {
    const url = `${window.location.origin}/?share=${rec.shareToken}`;
    void navigator.clipboard?.writeText(url);
    setCopiedId(rec.recordId);
    showToast('Read-only parent link copied');
    window.setTimeout(() => setCopiedId(null), 2500);
  };

  // Read-Only Shared View (for Parents / Guardians)
  if (previewShareToken) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-teal-800">
            Consent-First Read-Only Move-In Record
          </span>
          <button
            type="button"
            onClick={() => {
              setPreviewShareToken(null);
              window.history.replaceState({}, '', '/');
            }}
            className="text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            Exit Read-Only Preview
          </button>
        </div>

        {loadingShared ? (
          <div className="h-64 surface-card rounded-2xl" />
        ) : sharedError || !sharedRecord ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-sm text-red-800">
            {sharedError || 'Shared record not found.'}
          </div>
        ) : (
          <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <h1 className="text-2xl font-display font-semibold text-slate-900">
                {sharedRecord.propertyName}
              </h1>
              <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                Recorded by {sharedRecord.studentName} · Move-in Date:{' '}
                {sharedRecord.moveInDate} · Timestamp:{' '}
                {new Date(sharedRecord.timestamp).toLocaleString()}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-slate-100 text-sm">
              <div>
                <span className="text-xs text-slate-500">Agreed Monthly Rent</span>
                <p className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatINR(sharedRecord.agreedRent)}
                </p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Security Deposit</span>
                <p className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatINR(sharedRecord.agreedDeposit)}
                </p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Room Details</span>
                <p className="font-medium text-slate-900">
                  {sharedRecord.roomDetails || 'Not specified'}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <h2 className="font-semibold text-slate-900">
                Initial Condition Checklist
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                <li>Walls &amp; Paint: {sharedRecord.conditionChecklist.wallsAndPaint}</li>
                <li>Electrical: {sharedRecord.conditionChecklist.electricalAndLights}</li>
                <li>Plumbing: {sharedRecord.conditionChecklist.plumbingAndBath}</li>
                <li>Furniture &amp; Locks: {sharedRecord.conditionChecklist.furnitureAndLocks}</li>
              </ul>
              {sharedRecord.additionalCharges && (
                <p className="text-xs text-slate-600 pt-2">
                  <strong>Additional Charges:</strong> {sharedRecord.additionalCharges}
                </p>
              )}
              {sharedRecord.conditionNotes && (
                <p className="text-xs text-slate-600">
                  <strong>Notes:</strong> {sharedRecord.conditionNotes}
                </p>
              )}
            </div>

            {sharedRecord.photographs.length > 0 && (
              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  Move-In Condition Photographs
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {sharedRecord.photographs.map((ph) => (
                    <img
                      key={ph.id}
                      src={ph.dataUrl}
                      alt={ph.name}
                      className="w-full h-40 object-cover rounded-lg border border-slate-200"
                    />
                  ))}
                </div>
              </div>
            )}

            <p className="text-xs text-slate-500 pt-3 border-t border-slate-100">
              This is a personal move-in documentation record shared with
              explicit student consent and does not automatically constitute a
              legally binding rental agreement.
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="text-2xl sm:text-3xl font-display font-semibold text-slate-900 tracking-tight">
          Consent-First Move-In Documentation
        </h1>
        <p className="mt-1 text-sm text-slate-600 max-w-2xl">
          Record initial room condition, photographs, and agreed rent/deposit
          terms with an immutable timestamp. Share a read-only link with parents
          only when you opt in.
        </p>
      </div>

      {/* Legal Clarity Notice */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-900">
        <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <span>
          Documentation notice: Records created here serve as personal
          move-in evidence and reference checklists. Submitting a record does
          not automatically constitute a legally binding tenancy contract.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 surface-card rounded-2xl p-6 sm:p-7 space-y-5"
        >
          <h2 className="text-base font-semibold text-slate-900">
            Create New Move-In Record
          </h2>

          {!user && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-slate-700">
                Sign in (or use Student Demo Mode) to save timestamped move-in
                records to your account.
              </span>
              <button
                type="button"
                onClick={() => navigate({ name: 'auth', mode: 'login' })}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-lg shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="movein-select-pg"
                className="block text-xs font-medium text-slate-700"
              >
                Select Listed PG (optional)
              </label>
              <select
                id="movein-select-pg"
                value={selectedPropertyId}
                onChange={(e) => handleSelectProp(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              >
                <option value="">Custom / Off-platform PG</option>
                {properties.map((p) => (
                  <option key={p.propertyId} value={p.propertyId}>
                    {p.propertyName}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="movein-date"
                className="block text-xs font-medium text-slate-700"
              >
                Move-In Date *
              </label>
              <input
                id="movein-date"
                type="date"
                required
                value={moveInDate}
                onChange={(e) => setMoveInDate(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="movein-prop-name"
                className="block text-xs font-medium text-slate-700"
              >
                Property Name *
              </label>
              <input
                id="movein-prop-name"
                type="text"
                required
                value={propertyName}
                onChange={(e) => setPropertyName(e.target.value)}
                placeholder="e.g. Aravalli Study House"
                className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="movein-room"
                className="block text-xs font-medium text-slate-700"
              >
                Room Number / Bed Details
              </label>
              <input
                id="movein-room"
                type="text"
                value={roomDetails}
                onChange={(e) => setRoomDetails(e.target.value)}
                placeholder="e.g. Room 204, Window Bed"
                className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="movein-rent"
                className="block text-xs font-medium text-slate-700"
              >
                Agreed Monthly Rent (INR)
              </label>
              <input
                id="movein-rent"
                type="number"
                min={0}
                value={agreedRent}
                onChange={(e) => setAgreedRent(e.target.value)}
                placeholder="9500"
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="movein-deposit"
                className="block text-xs font-medium text-slate-700"
              >
                Agreed Security Deposit (INR)
              </label>
              <input
                id="movein-deposit"
                type="number"
                min={0}
                value={agreedDeposit}
                onChange={(e) => setAgreedDeposit(e.target.value)}
                placeholder="9500"
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="movein-extra"
              className="block text-xs font-medium text-slate-700"
            >
              Agreed Additional Charges &amp; Notice Terms
            </label>
            <input
              id="movein-extra"
              type="text"
              value={additionalCharges}
              onChange={(e) => setAdditionalCharges(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#12070c] text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <span className="block text-xs font-semibold text-slate-800">
              Initial Room Condition Checklist
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={wallsAndPaint}
                onChange={(e) => setWallsAndPaint(e.target.value)}
                aria-label="Walls and paint condition"
                placeholder="Walls & paint"
                className="h-9 px-3 text-xs bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
              <input
                type="text"
                value={electricalAndLights}
                onChange={(e) => setElectricalAndLights(e.target.value)}
                aria-label="Electrical condition"
                placeholder="Electrical & lights"
                className="h-9 px-3 text-xs bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
              <input
                type="text"
                value={plumbingAndBath}
                onChange={(e) => setPlumbingAndBath(e.target.value)}
                aria-label="Plumbing condition"
                placeholder="Plumbing & washroom"
                className="h-9 px-3 text-xs bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
              <input
                type="text"
                value={furnitureAndLocks}
                onChange={(e) => setFurnitureAndLocks(e.target.value)}
                aria-label="Furniture and locks condition"
                placeholder="Furniture & locks"
                className="h-9 px-3 text-xs bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="movein-notes"
              className="block text-xs font-medium text-slate-700"
            >
              Pre-existing Wear or Condition Notes
            </label>
            <textarea
              id="movein-notes"
              rows={3}
              value={conditionNotes}
              onChange={(e) => setConditionNotes(e.target.value)}
              placeholder="Note any pre-existing wall marks, meter reading on arrival, or missing keys..."
              className="w-full p-3 text-sm bg-[#12070c] text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-teal-400"
            />
          </div>

          {/* Photo upload */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-700">
              Upload Move-In Photographs (max 4, JPEG/PNG/WebP)
            </span>
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-lg cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Attach Room Photos</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => void handlePhotoUpload(e)}
                className="hidden"
              />
            </label>
            {photographs.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {photographs.map((ph) => (
                  <div key={ph.id} className="relative">
                    <img
                      src={ph.dataUrl}
                      alt={ph.name}
                      className="w-full h-20 object-cover rounded-lg border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPhotographs((prev) =>
                          prev.filter((item) => item.id !== ph.id),
                        )
                      }
                      className="mt-1 text-xs text-red-700 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Consent checkboxes */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={consentShareWithParent}
                onChange={(e) => setConsentShareWithParent(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-teal-400"
              />
              <span>
                Consent: Allow parents/guardians to view this record via a
                read-only link
              </span>
            </label>
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={consentShareWithOwner}
                onChange={(e) => setConsentShareWithOwner(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-teal-400"
              />
              <span>
                Consent: Record willingness to share this arrival log with the
                property owner
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 disabled:opacity-50 rounded-xl transition-colors cursor-pointer"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>
              {submitting ? 'Saving Record...' : 'Save Timestamped Move-In Record'}
            </span>
          </button>
        </form>

        {/* Saved Records */}
        <div className="lg:col-span-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Your Saved Move-In Records ({moveInRecords.length})
          </h2>

          {moveInRecords.length === 0 ? (
            <div className="surface-card rounded-2xl p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-900">
                No move-in records logged yet
              </p>
              <p className="text-xs text-slate-500">
                Submit the form on the left to save a timestamped move-in
                inspection record with optional parent read-only sharing.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {moveInRecords.map((rec) => (
                <article
                  key={rec.recordId}
                  className="surface-card rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {rec.propertyName}
                      </h3>
                      <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                        Move-in: {rec.moveInDate} · Saved{' '}
                        {new Date(rec.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      #{rec.recordId}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
                    <div>
                      <span className="text-slate-500">Agreed Rent:</span>{' '}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {formatINR(rec.agreedRent)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Deposit:</span>{' '}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {formatINR(rec.agreedDeposit)}
                      </strong>
                    </div>
                  </div>

                  {rec.conditionNotes && (
                    <p className="text-xs text-slate-600">{rec.conditionNotes}</p>
                  )}

                  {rec.photographs.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto">
                      {rec.photographs.map((ph) => (
                        <img
                          key={ph.id}
                          src={ph.dataUrl}
                          alt={ph.name}
                          className="w-16 h-16 object-cover rounded border border-slate-200 shrink-0"
                        />
                      ))}
                    </div>
                  )}

                  {rec.consentShareWithParent ? (
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(rec)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg cursor-pointer"
                      >
                        {copiedId === rec.recordId ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>Copy Read-Only Parent Link</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewShareToken(rec.shareToken)}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Preview Read-Only View
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 pt-1">
                      Private record (parent read-only sharing disabled)
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

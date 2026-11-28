import { X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { PanoramaViewer } from './PanoramaViewer.tsx';

export function TourModal() {
  const { tourPropertyId, closeTour, properties, navigate } = useApp();

  if (!tourPropertyId) return null;

  const property = properties.find((p) => p.propertyId === tourPropertyId);
  if (!property) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080305]/80 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`360° Virtual Tour — ${property.propertyName}`}
    >
      <div className="bg-[#180b10] border border-slate-200 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
              {property.propertyName}
            </h2>
            <p className="text-xs text-slate-500 truncate">
              {property.locality}, {property.city} · {property.roomType}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                const pid = property.propertyId;
                closeTour();
                navigate({ name: 'property', propertyId: pid });
              }}
              className="px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg cursor-pointer"
            >
              View Property Details
            </button>
            <button
              type="button"
              onClick={closeTour}
              aria-label="Close 360 tour"
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5">
          <PanoramaViewer
            scenes={property.panoramaImages}
            propertyName={property.propertyName}
          />
        </div>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import { ExternalLink, MapPinOff } from 'lucide-react';
import { calculateDistanceKm } from '../shared/housingUtils.ts';
import type { CollegeCampus, NearbyFacility } from '../shared/types.ts';

interface LocationMapProps {
  propertyName: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  college?: CollegeCampus;
  facilities: NearbyFacility[];
}

function createPinIcon(color: string, label: string, borderColor = '#fff6f8'): L.DivIcon {
  return L.divIcon({
    className: 'rentdirect-map-pin',
    html: `<div style="display:flex;align-items:center;gap:4px;background:${color};color:#fff6f8;padding:4px 8px;border-radius:6px;font-size:11px;font-weight:600;white-space:nowrap;box-shadow:0 2px 6px rgba(8,3,5,0.45);border:1.5px solid ${borderColor};">${label}</div>`,
    iconSize: [28, 24],
    iconAnchor: [14, 12],
  });
}

export function LocationMap({
  propertyName,
  address,
  latitude,
  longitude,
  college,
  facilities,
}: LocationMapProps) {
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const nearbyFacilities = useMemo(() => {
    if (latitude === null || longitude === null) return [];
    return facilities
      .map((fac) => ({
        ...fac,
        distKm: calculateDistanceKm(
          latitude,
          longitude,
          fac.latitude,
          fac.longitude,
        ),
      }))
      .filter((f) => f.distKm !== null && f.distKm <= 5)
      .sort((a, b) => (a.distKm ?? 99) - (b.distKm ?? 99));
  }, [facilities, latitude, longitude]);

  const collegeDistanceKm = useMemo(() => {
    if (!college || latitude === null || longitude === null) return null;
    return calculateDistanceKm(
      latitude,
      longitude,
      college.latitude,
      college.longitude,
    );
  }, [college, latitude, longitude]);

  useEffect(() => {
    if (
      latitude === null ||
      longitude === null ||
      !mapElRef.current
    ) {
      return;
    }

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapElRef.current, {
      center: [latitude, longitude],
      zoom: 15,
      scrollWheelZoom: false,
    });
    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const boundsPoints: [number, number][] = [[latitude, longitude]];

    const propMarker = L.marker([latitude, longitude], {
      icon: createPinIcon('#9b2647', 'PG', '#f7b9cc'),
    }).addTo(map);
    propMarker.bindPopup(
      `<strong style="color:#231215">${propertyName}</strong><br/><span style="font-size:12px;color:#584240">${address || 'Property Location'}</span>`,
    );

    if (college) {
      const distText =
        collegeDistanceKm !== null ? `${collegeDistanceKm} km straight-line` : '';
      const colMarker = L.marker([college.latitude, college.longitude], {
        icon: createPinIcon('#180b10', 'Campus', '#f7b9cc'),
      }).addTo(map);
      colMarker.bindPopup(
        `<strong style="color:#231215">${college.name}</strong><br/><span style="font-size:12px;color:#584240">${distText}</span>`,
      );
      if (collegeDistanceKm !== null && collegeDistanceKm <= 12) {
        boundsPoints.push([college.latitude, college.longitude]);
        L.polyline(
          [
            [latitude, longitude],
            [college.latitude, college.longitude],
          ],
          { color: '#9b2647', weight: 2.5, dashArray: '5, 6', opacity: 0.78 },
        ).addTo(map);
      }
    }

    const categoryLabels: Record<NearbyFacility['category'], string> = {
      grocery: 'Grocery',
      hospital: 'Medical',
      transit: 'Transit',
      pharmacy: 'Pharmacy',
    };

    for (const fac of nearbyFacilities) {
      const m = L.marker([fac.latitude, fac.longitude], {
        icon: createPinIcon('#4d2636', categoryLabels[fac.category], '#ecd8df'),
      }).addTo(map);
      m.bindPopup(
        `<strong style="color:#231215">${fac.name}</strong><br/><span style="font-size:12px;color:#584240">${fac.category.toUpperCase()} · ${fac.distKm} km away</span>`,
      );
      boundsPoints.push([fac.latitude, fac.longitude]);
    }

    if (boundsPoints.length > 1) {
      map.fitBounds(boundsPoints, { padding: [36, 36], maxZoom: 15 });
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [
    address,
    college,
    collegeDistanceKm,
    latitude,
    longitude,
    nearbyFacilities,
    propertyName,
  ]);

  if (latitude === null || longitude === null) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center">
        <MapPinOff className="w-8 h-8 text-slate-400 mx-auto mb-3" strokeWidth={1.5} />
        <h3 className="text-base font-semibold text-slate-900">
          Map Coordinates Not Provided
        </h3>
        <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
          The owner has not supplied latitude and longitude coordinates for this
          listing yet, so distance to campus and nearby facilities cannot be
          calculated.
        </p>
      </div>
    );
  }

  const directionsUrl = college
    ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${college.latitude}%2C${college.longitude}%3B${latitude}%2C${longitude}`
    : `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Location Intelligence (OpenStreetMap)
          </h3>
          <p className="text-xs text-slate-500">
            Straight-line distance &amp; illustrative sample campus-area POIs (no live traffic claims).
          </p>
        </div>

        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors self-start"
        >
          <span>Open Directions in OpenStreetMap</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <div
        ref={mapElRef}
        className="w-full h-[340px] rounded-xl border border-slate-200 overflow-hidden bg-slate-100"
      />

      {/* Facility & Campus Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="border border-slate-200 rounded-xl p-4 bg-[#14090e]">
          <span className="text-xs font-medium text-slate-500">
            Selected Campus Distance
          </span>
          {college ? (
            <div className="mt-1">
              <p className="text-sm font-semibold text-slate-900">
                {college.name}
              </p>
              <p className="text-sm text-teal-800 font-mono tabular-nums mt-0.5">
                {collegeDistanceKm !== null
                  ? `${collegeDistanceKm} km straight-line`
                  : 'Distance unavailable'}
              </p>
            </div>
          ) : (
            <p className="mt-1 text-sm text-slate-600">No campus selected</p>
          )}
        </div>

        <div className="border border-slate-200 rounded-xl p-4 bg-[#14090e]">
          <span className="text-xs font-medium text-slate-500">
            Nearby Sample Facilities (within 5 km)
          </span>
          {nearbyFacilities.length === 0 ? (
            <p className="mt-1 text-sm text-slate-600">
              No sample facility data stored for this coordinate region.
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {nearbyFacilities.slice(0, 4).map((fac) => (
                <li
                  key={fac.id}
                  className="flex items-center justify-between text-xs text-slate-700"
                >
                  <span className="truncate pr-2">
                    <strong className="capitalize font-medium text-slate-900">
                      {fac.category}:
                    </strong>{' '}
                    {fac.name}
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 shrink-0">
                    {fac.distKm} km
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

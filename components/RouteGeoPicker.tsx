'use client';

import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Crosshair,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Route,
  Store,
} from 'lucide-react';

export interface GeoCoords {
  lat: number;
  lng: number;
}

export function parseGeoCoords(raw?: string): GeoCoords | null {
  if (!raw) return null;
  const cleaned = raw.trim();
  const match = cleaned.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

export function calculateHaversineKm(fromRaw?: string, toRaw?: string): number | null {
  const a = parseGeoCoords(fromRaw);
  const b = parseGeoCoords(toRaw);
  if (!a || !b) return null;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Number((R * c).toFixed(2));
}

export function buildGoogleMapsPointUrl(value?: string): string {
  const q = (value || '').trim();
  if (!q) return 'https://www.google.com/maps';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export function buildGoogleMapsRouteUrl(fromVal?: string, toVal?: string): string {
  const origin = (fromVal || '').trim();
  const dest = (toVal || '').trim();
  if (origin && dest) {
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}`;
  }
  return buildGoogleMapsPointUrl(dest || origin);
}

function buildOsmEmbedUrl(coords: GeoCoords): string {
  const delta = 0.015;
  const bbox = `${(coords.lng - delta).toFixed(5)},${(coords.lat - delta).toFixed(5)},${(coords.lng + delta).toFixed(5)},${(coords.lat + delta).toFixed(5)}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`;
}

interface RouteGeoPickerProps {
  routeFrom: string;
  routeFromGeo: string;
  routeTo: string;
  routeToGeo: string;
  distanceKm: number | null;
  dealerGeo?: string;
  dealerName?: string;
  onChange: (patch: {
    routeFrom?: string;
    routeFromGeo?: string;
    routeTo?: string;
    routeToGeo?: string;
    distanceKm?: number | null;
  }) => void;
  onNotify?: (msg: string) => void;
}

export default function RouteGeoPicker({
  routeFrom,
  routeFromGeo,
  routeTo,
  routeToGeo,
  distanceKm,
  dealerGeo,
  dealerName,
  onChange,
  onNotify,
}: RouteGeoPickerProps) {
  const [locatingSide, setLocatingSide] = useState<'from' | 'to' | null>(null);
  const [previewSide, setPreviewSide] = useState<'from' | 'to' | null>(null);

  const fromCoords = parseGeoCoords(routeFromGeo);
  const toCoords = parseGeoCoords(routeToGeo);
  const computedKm = calculateHaversineKm(routeFromGeo, routeToGeo);

  const updateWithAutoDistance = (nextFromGeo: string, nextToGeo: string, extra: Record<string, unknown> = {}) => {
    const autoKm = calculateHaversineKm(nextFromGeo, nextToGeo);
    onChange({
      ...extra,
      ...(autoKm != null ? { distanceKm: autoKm } : {}),
    });
  };

  const captureGps = (side: 'from' | 'to') => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      onNotify?.('GPS is unavailable on this device. Paste geo coordinates manually.');
      return;
    }
    setLocatingSide(side);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
        if (side === 'from') {
          updateWithAutoDistance(coords, routeToGeo, {
            routeFromGeo: coords,
            routeFrom: routeFrom || 'Current GPS Location',
          });
        } else {
          updateWithAutoDistance(routeFromGeo, coords, {
            routeToGeo: coords,
            routeTo: routeTo || dealerName || 'Shop Location',
          });
        }
        setLocatingSide(null);
        setPreviewSide(side);
        onNotify?.(`${side === 'from' ? 'From' : 'To'} geo code captured.`);
      },
      () => {
        setLocatingSide(null);
        onNotify?.('Location permission denied or timed out. Paste lat, lng from Google Maps.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSwap = () => {
    onChange({
      routeFrom: routeTo,
      routeFromGeo: routeToGeo,
      routeTo: routeFrom,
      routeToGeo: routeFromGeo,
      distanceKm: calculateHaversineKm(routeToGeo, routeFromGeo) ?? distanceKm,
    });
  };

  const routeMapUrl = buildGoogleMapsRouteUrl(
    routeFromGeo.trim() || routeFrom.trim(),
    routeToGeo.trim() || routeTo.trim()
  );
  const previewCoords = previewSide === 'from' ? fromCoords : previewSide === 'to' ? toCoords : null;

  return (
    <div className="space-y-3 rounded-2xl border border-[#DCE6F5] bg-[#F7FAFF] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[13.5px] font-bold text-[#0A2E6E]">
          <Route className="w-4 h-4 text-[#0B6EF3]" />
          <span>Route From &amp; To (Geo Code)</span>
        </div>
        <button
          type="button"
          onClick={handleSwap}
          title="Swap From and To"
          className="h-7 px-2 rounded-lg bg-white border border-[#DCE6F5] hover:border-[#0B6EF3] text-[11px] font-bold text-[#0A2E6E] flex items-center gap-1 cursor-pointer"
        >
          <ArrowRightLeft className="w-3 h-3 text-[#0B6EF3]" />
          <span>Swap</span>
        </button>
      </div>

      {/* FROM */}
      <div className="rounded-xl bg-white border border-[#DCE6F5] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#0A2E6E]">
            <span className="w-2 h-2 rounded-full bg-[#15803D]" />
            From Location
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={locatingSide === 'from'}
              onClick={() => captureGps('from')}
              className="h-7 px-2 rounded-lg bg-[#EAF2FF] hover:bg-[#DCEAFF] text-[#0B6EF3] text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
            >
              {locatingSide === 'from' ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Crosshair className="w-3 h-3" />
              )}
              <span>GPS</span>
            </button>
            {fromCoords && (
              <button
                type="button"
                onClick={() => setPreviewSide(previewSide === 'from' ? null : 'from')}
                className="h-7 px-2 rounded-lg bg-[#F0F5FC] hover:bg-[#DFECFF] text-[#0A2E6E] text-[11px] font-bold cursor-pointer"
              >
                {previewSide === 'from' ? 'Hide Map' : 'Map'}
              </button>
            )}
            <a
              href={buildGoogleMapsPointUrl(routeFromGeo || routeFrom)}
              target="_blank"
              rel="noopener noreferrer"
              className="h-7 px-2 rounded-lg bg-[#F0F5FC] hover:bg-[#DFECFF] text-[#0A2E6E] text-[11px] font-bold inline-flex items-center gap-1"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Maps</span>
            </a>
          </div>
        </div>
        <input
          type="text"
          value={routeFrom}
          onChange={(e) => onChange({ routeFrom: e.target.value })}
          placeholder="Start point / city / area"
          className="w-full h-10 px-3 rounded-lg bg-white border border-[#CED9EA] text-[13.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
        />
        <input
          type="text"
          value={routeFromGeo}
          onChange={(e) => updateWithAutoDistance(e.target.value, routeToGeo, { routeFromGeo: e.target.value })}
          placeholder="Geo code (lat, lng e.g. 22.7196, 75.8577)"
          className="w-full h-9 px-3 rounded-lg bg-[#F8FAFD] border border-[#DCE6F5] text-[12.5px] font-medium text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3]"
        />
      </div>

      {/* TO */}
      <div className="rounded-xl bg-white border border-[#DCE6F5] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#0A2E6E]">
            <span className="w-2 h-2 rounded-full bg-[#DC2626]" />
            To Location
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {dealerGeo && (
              <button
                type="button"
                onClick={() => {
                  updateWithAutoDistance(routeFromGeo, dealerGeo, {
                    routeToGeo: dealerGeo,
                    routeTo: routeTo || dealerName || 'Dealer Shop',
                  });
                  setPreviewSide('to');
                  onNotify?.('Applied saved dealer geo code.');
                }}
                className="h-7 px-2 rounded-lg bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Store className="w-3 h-3" />
                <span>Dealer Geo</span>
              </button>
            )}
            <button
              type="button"
              disabled={locatingSide === 'to'}
              onClick={() => captureGps('to')}
              className="h-7 px-2 rounded-lg bg-[#EAF2FF] hover:bg-[#DCEAFF] text-[#0B6EF3] text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
            >
              {locatingSide === 'to' ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Crosshair className="w-3 h-3" />
              )}
              <span>GPS</span>
            </button>
            {toCoords && (
              <button
                type="button"
                onClick={() => setPreviewSide(previewSide === 'to' ? null : 'to')}
                className="h-7 px-2 rounded-lg bg-[#F0F5FC] hover:bg-[#DFECFF] text-[#0A2E6E] text-[11px] font-bold cursor-pointer"
              >
                {previewSide === 'to' ? 'Hide Map' : 'Map'}
              </button>
            )}
            <a
              href={buildGoogleMapsPointUrl(routeToGeo || routeTo || dealerName)}
              target="_blank"
              rel="noopener noreferrer"
              className="h-7 px-2 rounded-lg bg-[#F0F5FC] hover:bg-[#DFECFF] text-[#0A2E6E] text-[11px] font-bold inline-flex items-center gap-1"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Maps</span>
            </a>
          </div>
        </div>
        <input
          type="text"
          value={routeTo}
          onChange={(e) => onChange({ routeTo: e.target.value })}
          placeholder="Destination / dealer shop / city"
          className="w-full h-10 px-3 rounded-lg bg-white border border-[#CED9EA] text-[13.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
        />
        <input
          type="text"
          value={routeToGeo}
          onChange={(e) => updateWithAutoDistance(routeFromGeo, e.target.value, { routeToGeo: e.target.value })}
          placeholder="Geo code (lat, lng e.g. 23.1765, 75.7885)"
          className="w-full h-9 px-3 rounded-lg bg-[#F8FAFD] border border-[#DCE6F5] text-[12.5px] font-medium text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3]"
        />
      </div>

      {/* Inline OpenStreetMap pin preview */}
      {previewCoords && (
        <div className="rounded-xl overflow-hidden border border-[#CFE0FF] bg-white">
          <div className="px-3 py-1.5 bg-[#EAF2FF] flex items-center justify-between text-[11.5px] font-bold text-[#0A2E6E]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#0B6EF3]" />
              {previewSide === 'from' ? 'From' : 'To'} Pin Preview ({previewCoords.lat.toFixed(4)}, {previewCoords.lng.toFixed(4)})
            </span>
            <button
              type="button"
              onClick={() => setPreviewSide(null)}
              className="text-[#0B6EF3] hover:underline cursor-pointer"
            >
              Close
            </button>
          </div>
          <iframe
            title="Selected location preview"
            src={buildOsmEmbedUrl(previewCoords)}
            className="w-full h-[180px] border-0"
            loading="lazy"
          />
        </div>
      )}

      {/* Distance (KM) + Open Route in Google Maps */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5 items-end pt-0.5">
        <div>
          <label
            htmlFor="sv-distance-km"
            className="flex items-center justify-between text-[12.5px] font-bold text-[#0A2E6E] mb-1"
          >
            <span>Distance (KM)</span>
            {computedKm != null && (
              <button
                type="button"
                onClick={() => onChange({ distanceKm: computedKm })}
                className="text-[11px] font-bold text-[#0B6EF3] hover:underline cursor-pointer"
              >
                Auto: {computedKm} KM
              </button>
            )}
          </label>
          <div className="h-[42px] rounded-xl bg-white border border-[#CED9EA] focus-within:border-[#0B6EF3] flex items-center overflow-hidden">
            <input
              id="sv-distance-km"
              type="number"
              min={0}
              step="0.1"
              value={distanceKm ?? ''}
              onChange={(e) =>
                onChange({
                  distanceKm:
                    e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0),
                })
              }
              placeholder={computedKm != null ? String(computedKm) : '0.0'}
              className="flex-1 h-full px-3 text-[14px] font-bold text-[#0A2E6E] tabular-nums focus:outline-none"
            />
            <span className="px-3 h-full flex items-center bg-[#F0F5FC] border-l border-[#DCE6F5] text-[12px] font-bold text-[#476088]">
              KM
            </span>
          </div>
          <p className="mt-1 text-[10.5px] text-[#52698E]">
            Tip: Open Google Maps to copy coordinates (lat, lng) or check exact road KM.
          </p>
        </div>

        <a
          href={routeMapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="h-[42px] px-3.5 rounded-xl bg-[#0B6EF3] hover:bg-[#085AD1] text-white text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs transition-colors sm:mb-[22px]"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>Open Route in Google Maps</span>
        </a>
      </div>
    </div>
  );
}

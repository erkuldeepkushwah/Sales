'use client';

import React, { useId, useRef, useState } from 'react';
import {
  ArrowRightLeft,
  Crosshair,
  ExternalLink,
  Loader2,
  Map as MapIcon,
  Navigation,
  Route,
  Search,
  Store,
  Trash2,
} from 'lucide-react';
import InteractiveRouteMap, { type DistanceMode } from './InteractiveRouteMap';

export interface GeoCoords {
  lat: number;
  lng: number;
}

interface SearchResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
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

function formatCoords(c: GeoCoords): string {
  return `${c.lat.toFixed(6)}, ${c.lng.toFixed(6)}`;
}

function shortPlaceLabel(displayName: string): string {
  const parts = displayName
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.slice(0, 2).join(', ') || displayName;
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
  const distanceInputId = useId();
  const [locatingSide, setLocatingSide] = useState<'from' | 'to' | null>(null);
  const [showMap, setShowMap] = useState(true);
  const [activePin, setActivePin] = useState<'from' | 'to'>(() =>
    parseGeoCoords(routeFromGeo) && !parseGeoCoords(routeToGeo) ? 'to' : 'from'
  );
  const [computedInfo, setComputedInfo] = useState<{
    km: number;
    mode: DistanceMode;
  } | null>(null);

  // Place search (Nominatim, free OpenStreetMap geocoding)
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchError, setSearchError] = useState('');
  const [focusTarget, setFocusTarget] = useState<{
    coords: GeoCoords;
    zoom?: number;
    nonce: number;
  } | null>(null);
  const focusNonceRef = useRef(0);

  const fromCoords = parseGeoCoords(routeFromGeo);
  const toCoords = parseGeoCoords(routeToGeo);
  const fallbackKm = calculateHaversineKm(routeFromGeo, routeToGeo);

  const handleMapSelectPoint = (pin: 'from' | 'to', coords: GeoCoords) => {
    const formatted = formatCoords(coords);
    if (pin === 'from') {
      const nextKm = calculateHaversineKm(formatted, routeToGeo);
      onChange({
        routeFromGeo: formatted,
        routeFrom: routeFrom.trim() || `Pin (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
        ...(nextKm != null ? { distanceKm: nextKm } : {}),
      });
      if (!toCoords) {
        setActivePin('to');
        onNotify?.('From (A) pin placed. Tap map to place To (B) pin.');
      } else {
        onNotify?.('From (A) pin updated — calculating distance.');
      }
    } else {
      const nextKm = calculateHaversineKm(routeFromGeo, formatted);
      onChange({
        routeToGeo: formatted,
        routeTo:
          routeTo.trim() ||
          dealerName?.trim() ||
          `Pin (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
        ...(nextKm != null ? { distanceKm: nextKm } : {}),
      });
      if (!fromCoords) {
        setActivePin('from');
        onNotify?.('To (B) pin placed. Tap map to place From (A) pin.');
      } else {
        onNotify?.('To (B) pin updated — calculating distance.');
      }
    }
  };

  const handleDistanceComputed = (
    km: number,
    mode: DistanceMode,
    userTriggered: boolean
  ) => {
    setComputedInfo({ km, mode });
    if (userTriggered) {
      onChange({ distanceKm: km });
    }
  };

  const handleSearchPlaces = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setSearchError('');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=in&q=${encodeURIComponent(q)}`,
        { headers: { Accept: 'application/json' } }
      );
      if (!res.ok) throw new Error('Search unavailable');
      const data: SearchResult[] = await res.json();
      setSearchResults(Array.isArray(data) ? data : []);
      if (!Array.isArray(data) || data.length === 0) {
        setSearchError('No matching places found.');
      }
    } catch {
      setSearchResults([]);
      setSearchError('Could not search places right now. Tap map to drop a pin directly.');
    } finally {
      setSearching(false);
    }
  };

  const handlePickSearchResult = (item: SearchResult) => {
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const coords: GeoCoords = {
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
    };
    const formatted = formatCoords(coords);
    const label = shortPlaceLabel(item.display_name);

    focusNonceRef.current += 1;
    setFocusTarget({ coords, zoom: 13, nonce: focusNonceRef.current });
    setSearchResults([]);
    setSearchQuery('');
    setShowMap(true);

    if (activePin === 'from') {
      const nextKm = calculateHaversineKm(formatted, routeToGeo);
      onChange({
        routeFrom: label,
        routeFromGeo: formatted,
        ...(nextKm != null ? { distanceKm: nextKm } : {}),
      });
      if (!toCoords) setActivePin('to');
      onNotify?.(`From (A) set to ${label}`);
    } else {
      const nextKm = calculateHaversineKm(routeFromGeo, formatted);
      onChange({
        routeTo: label,
        routeToGeo: formatted,
        ...(nextKm != null ? { distanceKm: nextKm } : {}),
      });
      if (!fromCoords) setActivePin('from');
      onNotify?.(`To (B) set to ${label}`);
    }
  };

  const updateWithAutoDistance = (
    nextFromGeo: string,
    nextToGeo: string,
    extra: Record<string, unknown> = {}
  ) => {
    const autoKm = calculateHaversineKm(nextFromGeo, nextToGeo);
    onChange({
      ...extra,
      ...(autoKm != null ? { distanceKm: autoKm } : {}),
    });
  };

  const captureGps = (side: 'from' | 'to') => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      onNotify?.('GPS is unavailable on this device. Place a pin on the map instead.');
      return;
    }
    setLocatingSide(side);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: GeoCoords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        const formatted = formatCoords(coords);
        focusNonceRef.current += 1;
        setFocusTarget({ coords, zoom: 14, nonce: focusNonceRef.current });
        setShowMap(true);

        if (side === 'from') {
          updateWithAutoDistance(formatted, routeToGeo, {
            routeFromGeo: formatted,
            routeFrom: routeFrom || 'Current GPS Location',
          });
          if (!toCoords) setActivePin('to');
        } else {
          updateWithAutoDistance(routeFromGeo, formatted, {
            routeToGeo: formatted,
            routeTo: routeTo || dealerName || 'Shop Location',
          });
          if (!fromCoords) setActivePin('from');
        }
        setLocatingSide(null);
        onNotify?.(`${side === 'from' ? 'From (A)' : 'To (B)'} GPS pin placed.`);
      },
      () => {
        setLocatingSide(null);
        onNotify?.('Location permission denied or timed out. Tap the map to drop pins.');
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

  const handleClearPin = (side: 'from' | 'to') => {
    setComputedInfo(null);
    if (side === 'from') {
      onChange({ routeFrom: '', routeFromGeo: '', distanceKm: null });
      setActivePin('from');
    } else {
      onChange({ routeTo: '', routeToGeo: '', distanceKm: null });
      setActivePin('to');
    }
  };

  const routeMapUrl = buildGoogleMapsRouteUrl(
    routeFromGeo.trim() || routeFrom.trim(),
    routeToGeo.trim() || routeTo.trim()
  );

  const autoDisplayKm = computedInfo?.km ?? fallbackKm;
  const autoDisplayLabel = computedInfo?.mode === 'road' ? 'Road' : 'Direct';

  return (
    <div className="space-y-3 rounded-2xl border border-[#DCE6F5] bg-[#F7FAFF] p-3.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 text-[13.5px] font-bold text-[#0A2E6E]">
          <Route className="w-4 h-4 text-[#0B6EF3]" />
          <span>Route Map &amp; Pin Distance</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowMap((prev) => !prev)}
            className="h-7 px-2 rounded-lg bg-white border border-[#DCE6F5] hover:border-[#0B6EF3] text-[11px] font-bold text-[#0A2E6E] flex items-center gap-1 cursor-pointer"
          >
            <MapIcon className="w-3 h-3 text-[#0B6EF3]" />
            <span>{showMap ? 'Hide Map' : 'Show Map'}</span>
          </button>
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
      </div>

      {/* Place Search + Interactive Leaflet Pin Map */}
      {showMap && (
        <div className="space-y-2">
          <div className="relative">
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#6B80A0] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (searchError) setSearchError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleSearchPlaces();
                    }
                  }}
                  placeholder={`Search place for ${activePin === 'from' ? 'From (A)' : 'To (B)'} pin (e.g. Indore, Ujjain)`}
                  className="w-full h-9 pl-8 pr-2.5 rounded-lg bg-white border border-[#CED9EA] text-[12.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
                />
              </div>
              <button
                type="button"
                disabled={searching || !searchQuery.trim()}
                onClick={() => void handleSearchPlaces()}
                className="h-9 px-3 rounded-lg bg-[#0B6EF3] hover:bg-[#085AD1] disabled:opacity-50 text-white text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                {searching ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <span>Find</span>
                )}
              </button>
            </div>

            {searchError && (
              <p className="mt-1 text-[11px] font-medium text-[#B45309]">{searchError}</p>
            )}

            {searchResults.length > 0 && (
              <div className="mt-1 rounded-xl bg-white border border-[#CFE0FF] shadow-md divide-y divide-[#EEF3FA] overflow-hidden max-h-44 overflow-y-auto">
                {searchResults.map((item) => (
                  <button
                    key={item.place_id}
                    type="button"
                    onClick={() => handlePickSearchResult(item)}
                    className="w-full px-3 py-2 text-left text-[12px] text-[#0A2E6E] hover:bg-[#EAF2FF] flex items-start gap-2 cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-full text-[9px] font-extrabold text-white flex items-center justify-center shrink-0 ${
                        activePin === 'from' ? 'bg-[#15803D]' : 'bg-[#DC2626]'
                      }`}
                    >
                      {activePin === 'from' ? 'A' : 'B'}
                    </span>
                    <span className="leading-snug">{item.display_name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <InteractiveRouteMap
            fromCoords={fromCoords}
            toCoords={toCoords}
            fromLabel={routeFrom || 'From (A)'}
            toLabel={routeTo || dealerName || 'To (B)'}
            activePin={activePin}
            onActivePinChange={setActivePin}
            onSelectPoint={handleMapSelectPoint}
            onDistanceComputed={handleDistanceComputed}
            focusTarget={focusTarget}
          />
          <p className="text-[11px] text-[#52698E]">
            Tap anywhere on the map to place the{' '}
            <strong className={activePin === 'from' ? 'text-[#15803D]' : 'text-[#DC2626]'}>
              {activePin === 'from' ? 'From (A)' : 'To (B)'}
            </strong>{' '}
            pin, or drag pins anytime to auto-calculate road distance.
          </p>
        </div>
      )}

      {/* FROM */}
      <div
        className={`rounded-xl bg-white border p-3 space-y-2 transition-colors ${
          activePin === 'from' ? 'border-[#15803D] ring-1 ring-[#15803D]/20' : 'border-[#DCE6F5]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActivePin('from')}
            className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#0A2E6E] cursor-pointer"
          >
            <span className="w-4 h-4 rounded-full bg-[#15803D] text-white text-[9.5px] font-extrabold flex items-center justify-center">
              A
            </span>
            <span>From Location</span>
          </button>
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
            {(routeFrom || routeFromGeo) && (
              <button
                type="button"
                onClick={() => handleClearPin('from')}
                title="Clear From pin"
                className="h-7 px-1.5 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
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
          onFocus={() => setActivePin('from')}
          onChange={(e) => onChange({ routeFrom: e.target.value })}
          placeholder="Start point / city / area"
          className="w-full h-10 px-3 rounded-lg bg-white border border-[#CED9EA] text-[13.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
        />
        <input
          type="text"
          value={routeFromGeo}
          onFocus={() => setActivePin('from')}
          onChange={(e) =>
            updateWithAutoDistance(e.target.value, routeToGeo, {
              routeFromGeo: e.target.value,
            })
          }
          placeholder="Geo code (lat, lng e.g. 22.7196, 75.8577)"
          className="w-full h-9 px-3 rounded-lg bg-[#F8FAFD] border border-[#DCE6F5] text-[12.5px] font-medium text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3]"
        />
      </div>

      {/* TO */}
      <div
        className={`rounded-xl bg-white border p-3 space-y-2 transition-colors ${
          activePin === 'to' ? 'border-[#DC2626] ring-1 ring-[#DC2626]/20' : 'border-[#DCE6F5]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActivePin('to')}
            className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#0A2E6E] cursor-pointer"
          >
            <span className="w-4 h-4 rounded-full bg-[#DC2626] text-white text-[9.5px] font-extrabold flex items-center justify-center">
              B
            </span>
            <span>To Location</span>
          </button>
          <div className="flex items-center gap-1.5 flex-wrap">
            {dealerGeo && (
              <button
                type="button"
                onClick={() => {
                  const parsed = parseGeoCoords(dealerGeo);
                  if (parsed) {
                    focusNonceRef.current += 1;
                    setFocusTarget({ coords: parsed, zoom: 14, nonce: focusNonceRef.current });
                  }
                  setShowMap(true);
                  updateWithAutoDistance(routeFromGeo, dealerGeo, {
                    routeToGeo: dealerGeo,
                    routeTo: routeTo || dealerName || 'Dealer Shop',
                  });
                  onNotify?.('Applied saved dealer geo pin.');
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
            {(routeTo || routeToGeo) && (
              <button
                type="button"
                onClick={() => handleClearPin('to')}
                title="Clear To pin"
                className="h-7 px-1.5 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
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
          onFocus={() => setActivePin('to')}
          onChange={(e) => onChange({ routeTo: e.target.value })}
          placeholder="Destination / dealer shop / city"
          className="w-full h-10 px-3 rounded-lg bg-white border border-[#CED9EA] text-[13.5px] font-medium text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
        />
        <input
          type="text"
          value={routeToGeo}
          onFocus={() => setActivePin('to')}
          onChange={(e) =>
            updateWithAutoDistance(routeFromGeo, e.target.value, {
              routeToGeo: e.target.value,
            })
          }
          placeholder="Geo code (lat, lng e.g. 23.1765, 75.7885)"
          className="w-full h-9 px-3 rounded-lg bg-[#F8FAFD] border border-[#DCE6F5] text-[12.5px] font-medium text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3]"
        />
      </div>

      {/* Distance (KM) + Open Route in Google Maps */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5 items-end pt-0.5">
        <div>
          <label
            htmlFor={distanceInputId}
            className="flex items-center justify-between text-[12.5px] font-bold text-[#0A2E6E] mb-1"
          >
            <span>Distance (KM)</span>
            {autoDisplayKm != null && (
              <button
                type="button"
                onClick={() => onChange({ distanceKm: autoDisplayKm })}
                className="text-[11px] font-bold text-[#0B6EF3] hover:underline cursor-pointer tabular-nums"
              >
                {autoDisplayLabel}: {autoDisplayKm} KM
              </button>
            )}
          </label>
          <div className="h-[42px] rounded-xl bg-white border border-[#CED9EA] focus-within:border-[#0B6EF3] flex items-center overflow-hidden">
            <input
              id={distanceInputId}
              type="number"
              min={0}
              step="0.1"
              value={distanceKm ?? ''}
              onChange={(e) =>
                onChange({
                  distanceKm:
                    e.target.value === ''
                      ? null
                      : Math.max(0, Number(e.target.value) || 0),
                })
              }
              placeholder={autoDisplayKm != null ? String(autoDisplayKm) : '0.0'}
              className="flex-1 h-full px-3 text-[14px] font-bold text-[#0A2E6E] tabular-nums focus:outline-none"
            />
            <span className="px-3 h-full flex items-center bg-[#F0F5FC] border-l border-[#DCE6F5] text-[12px] font-bold text-[#476088]">
              KM
            </span>
          </div>
          <p className="mt-1 text-[10.5px] text-[#52698E]">
            Auto-calculated from road route when both A &amp; B pins are placed. You can also edit manually.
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

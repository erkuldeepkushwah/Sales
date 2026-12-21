'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type LType from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Loader2, LocateFixed, MapPin, Navigation } from 'lucide-react';

export interface MapCoords {
  lat: number;
  lng: number;
}

export type DistanceMode = 'road' | 'straight';

interface InteractiveRouteMapProps {
  fromCoords: MapCoords | null;
  toCoords: MapCoords | null;
  fromLabel?: string;
  toLabel?: string;
  activePin: 'from' | 'to';
  onActivePinChange: (pin: 'from' | 'to') => void;
  onSelectPoint: (pin: 'from' | 'to', coords: MapCoords) => void;
  onDistanceComputed?: (km: number, mode: DistanceMode, userTriggered: boolean) => void;
  focusTarget?: { coords: MapCoords; zoom?: number; nonce: number } | null;
}

const DEFAULT_CENTER: [number, number] = [22.9, 76.0];
const DEFAULT_ZOOM = 7;

function haversineKm(a: MapCoords, b: MapCoords): number {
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

function buildPinIcon(L: typeof LType, pin: 'from' | 'to') {
  const isFrom = pin === 'from';
  const bg = isFrom ? '#15803D' : '#DC2626';
  const letter = isFrom ? 'A' : 'B';
  return L.divIcon({
    className: 'fs-route-pin',
    html: `<div style="
      width:30px;height:30px;border-radius:9999px;
      background:${bg};color:#fff;font-weight:800;font-size:13px;
      display:flex;align-items:center;justify-content:center;
      border:3px solid #fff;
      box-shadow:0 4px 12px rgba(10,46,110,0.38);
      cursor:grab;
    ">${letter}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function coordKey(c: MapCoords | null): string {
  return c ? `${c.lat.toFixed(5)},${c.lng.toFixed(5)}` : '';
}

export default function InteractiveRouteMap({
  fromCoords,
  toCoords,
  fromLabel,
  toLabel,
  activePin,
  onActivePinChange,
  onSelectPoint,
  onDistanceComputed,
  focusTarget,
}: InteractiveRouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const leafletRef = useRef<typeof LType | null>(null);
  const fromMarkerRef = useRef<LType.Marker | null>(null);
  const toMarkerRef = useRef<LType.Marker | null>(null);
  const lineRef = useRef<LType.Polyline | null>(null);

  const activePinRef = useRef(activePin);
  const onSelectPointRef = useRef(onSelectPoint);
  const onDistanceComputedRef = useRef(onDistanceComputed);

  const initialPairKeyRef = useRef<string | null>(null);
  const lastFittedKeyRef = useRef<string>('');
  const abortRef = useRef<AbortController | null>(null);

  const [mapReady, setMapReady] = useState(false);
  const [roadResult, setRoadResult] = useState<{
    pairKey: string;
    km: number;
  } | null>(null);
  const [loadingPairKey, setLoadingPairKey] = useState<string>('');

  useEffect(() => {
    activePinRef.current = activePin;
  }, [activePin]);

  useEffect(() => {
    onSelectPointRef.current = onSelectPoint;
  }, [onSelectPoint]);

  useEffect(() => {
    onDistanceComputedRef.current = onDistanceComputed;
  }, [onDistanceComputed]);

  const fromKey = coordKey(fromCoords);
  const toKey = coordKey(toCoords);
  const pairKey = fromKey && toKey ? `${fromKey}|${toKey}` : '';

  const straightKm = useMemo(
    () => (fromCoords && toCoords ? haversineKm(fromCoords, toCoords) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fromKey, toKey]
  );

  const distanceInfo: { km: number; mode: DistanceMode } | null =
    pairKey && roadResult?.pairKey === pairKey
      ? { km: roadResult.km, mode: 'road' }
      : straightKm != null
      ? { km: straightKm, mode: 'straight' }
      : null;

  const routeLoading = Boolean(pairKey) && loadingPairKey === pairKey;

  // Initialize Leaflet map once on client
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    let invalidateTimer: number | null = null;

    if (initialPairKeyRef.current === null) {
      initialPairKeyRef.current = pairKey;
    }

    (async () => {
      const L = await import('leaflet');
      if (cancelled || !containerRef.current) return;

      leafletRef.current = L;
      const map = L.map(containerRef.current, {
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        zoomControl: false,
      });

      L.control.zoom({ position: 'topright' }).addTo(map);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);

      map.on('click', (e: LType.LeafletMouseEvent) => {
        const next: MapCoords = {
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
        };
        onSelectPointRef.current(activePinRef.current, next);
      });

      mapRef.current = map;
      setMapReady(true);

      invalidateTimer = window.setTimeout(() => {
        map.invalidateSize();
      }, 140);

      if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
        resizeObserver = new ResizeObserver(() => {
          map.invalidateSize();
        });
        resizeObserver.observe(containerRef.current);
      }
    })();

    return () => {
      cancelled = true;
      if (invalidateTimer != null) window.clearTimeout(invalidateTimer);
      resizeObserver?.disconnect();
      abortRef.current?.abort();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      fromMarkerRef.current = null;
      toMarkerRef.current = null;
      lineRef.current = null;
      leafletRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync From / To draggable markers
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!mapReady || !map || !L) return;

    if (fromCoords) {
      const latlng: [number, number] = [fromCoords.lat, fromCoords.lng];
      if (!fromMarkerRef.current) {
        const marker = L.marker(latlng, {
          draggable: true,
          icon: buildPinIcon(L, 'from'),
          title: fromLabel || 'From (A) — drag to move',
        }).addTo(map);
        marker.on('dragend', () => {
          const p = marker.getLatLng();
          onSelectPointRef.current('from', {
            lat: Number(p.lat.toFixed(6)),
            lng: Number(p.lng.toFixed(6)),
          });
        });
        fromMarkerRef.current = marker;
      } else {
        fromMarkerRef.current.setLatLng(latlng);
      }
    } else if (fromMarkerRef.current) {
      fromMarkerRef.current.remove();
      fromMarkerRef.current = null;
    }

    if (toCoords) {
      const latlng: [number, number] = [toCoords.lat, toCoords.lng];
      if (!toMarkerRef.current) {
        const marker = L.marker(latlng, {
          draggable: true,
          icon: buildPinIcon(L, 'to'),
          title: toLabel || 'To (B) — drag to move',
        }).addTo(map);
        marker.on('dragend', () => {
          const p = marker.getLatLng();
          onSelectPointRef.current('to', {
            lat: Number(p.lat.toFixed(6)),
            lng: Number(p.lng.toFixed(6)),
          });
        });
        toMarkerRef.current = marker;
      } else {
        toMarkerRef.current.setLatLng(latlng);
      }
    } else if (toMarkerRef.current) {
      toMarkerRef.current.remove();
      toMarkerRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, fromKey, toKey]);

  // Fit bounds smoothly when pin placement changes
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!mapReady || !map || !L) return;

    const fitKey = `${fromKey}|${toKey}`;
    if (!fitKey || fitKey === '|' || fitKey === lastFittedKeyRef.current) return;
    lastFittedKeyRef.current = fitKey;

    if (fromCoords && toCoords) {
      const bounds = L.latLngBounds(
        [fromCoords.lat, fromCoords.lng],
        [toCoords.lat, toCoords.lng]
      );
      map.fitBounds(bounds, { padding: [46, 46], maxZoom: 15 });
    } else {
      const single = fromCoords || toCoords;
      if (single) {
        map.setView([single.lat, single.lng], Math.max(map.getZoom(), 13));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, fromKey, toKey]);

  // Jump view when user picks a search result
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !focusTarget) return;
    map.setView(
      [focusTarget.coords.lat, focusTarget.coords.lng],
      focusTarget.zoom ?? 14
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, focusTarget?.nonce]);

  // Draw route line & auto-calculate distance (OSRM driving KM with Haversine fallback)
  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!mapReady || !map || !L) return;

    abortRef.current?.abort();

    if (!fromCoords || !toCoords) {
      if (lineRef.current) {
        lineRef.current.remove();
        lineRef.current = null;
      }
      return;
    }

    const userTriggered =
      initialPairKeyRef.current !== null && pairKey !== initialPairKeyRef.current;
    // After the initial mount pair is consumed, all subsequent changes are user actions
    if (pairKey !== initialPairKeyRef.current) {
      initialPairKeyRef.current = '';
    }

    // Immediate straight-line Haversine feedback & dashed polyline
    const localStraightKm = haversineKm(fromCoords, toCoords);
    onDistanceComputedRef.current?.(localStraightKm, 'straight', userTriggered);

    if (lineRef.current) {
      lineRef.current.remove();
      lineRef.current = null;
    }
    lineRef.current = L.polyline(
      [
        [fromCoords.lat, fromCoords.lng],
        [toCoords.lat, toCoords.lng],
      ],
      {
        color: '#0B6EF3',
        weight: 3.5,
        dashArray: '6 8',
        opacity: 0.85,
      }
    ).addTo(map);

    // Try OSRM road route (free, no API key)
    const controller = new AbortController();
    abortRef.current = controller;
    const activePairKey = pairKey;
    const timeoutId = window.setTimeout(() => controller.abort(), 6000);
    const startLoadingTimer = window.setTimeout(() => {
      if (abortRef.current === controller) setLoadingPairKey(activePairKey);
    }, 0);

    const url = `https://router.project-osrm.org/route/v1/driving/${fromCoords.lng},${fromCoords.lat};${toCoords.lng},${toCoords.lat}?overview=full&geometries=geojson`;

    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('OSRM unavailable');
        return res.json();
      })
      .then((data) => {
        const route = data?.routes?.[0];
        if (!route || typeof route.distance !== 'number') return;
        const coords: [number, number][] = Array.isArray(route.geometry?.coordinates)
          ? route.geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng])
          : [];
        const roadKm = Number((route.distance / 1000).toFixed(2));
        if (mapRef.current && coords.length >= 2) {
          if (lineRef.current) {
            lineRef.current.remove();
          }
          lineRef.current = L.polyline(coords, {
            color: '#0B6EF3',
            weight: 4.5,
            opacity: 0.9,
          }).addTo(mapRef.current);
        }
        setRoadResult({ pairKey: activePairKey, km: roadKm });
        onDistanceComputedRef.current?.(roadKm, 'road', userTriggered);
      })
      .catch(() => {
        // Keep straight-line Haversine polyline and distance as fallback
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        window.clearTimeout(startLoadingTimer);
        if (abortRef.current === controller) {
          setLoadingPairKey('');
        }
      });

    return () => {
      window.clearTimeout(timeoutId);
      window.clearTimeout(startLoadingTimer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, pairKey]);

  const handleFitBounds = () => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L) return;
    if (fromCoords && toCoords) {
      map.fitBounds(
        L.latLngBounds([fromCoords.lat, fromCoords.lng], [toCoords.lat, toCoords.lng]),
        { padding: [46, 46], maxZoom: 15 }
      );
    } else if (fromCoords || toCoords) {
      const c = (fromCoords || toCoords)!;
      map.setView([c.lat, c.lng], 14);
    }
  };

  return (
    <div className="relative isolate rounded-xl overflow-hidden border border-[#CFE0FF] bg-[#E8F0FA]">
      <div
        ref={containerRef}
        className="w-full h-[260px] z-0 cursor-crosshair"
        aria-label="Interactive route map. Tap to place From and To pins."
      />

      {!mapReady && (
        <div className="absolute inset-0 z-[900] bg-[#EAF2FF]/90 flex items-center justify-center gap-2 text-[12.5px] font-bold text-[#0A2E6E]">
          <Loader2 className="w-4 h-4 animate-spin text-[#0B6EF3]" />
          <span>Loading route map…</span>
        </div>
      )}

      {/* Floating Pin Mode Selector */}
      <div className="absolute top-2.5 left-2.5 z-[900] flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onActivePinChange('from')}
          className={`h-8 px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow-sm border transition-all cursor-pointer ${
            activePin === 'from'
              ? 'bg-[#15803D] border-[#15803D] text-white'
              : 'bg-white/95 border-[#DCE6F5] text-[#0A2E6E] hover:bg-white'
          }`}
        >
          <span
            className={`w-4 h-4 rounded-full text-[9.5px] font-extrabold flex items-center justify-center ${
              activePin === 'from'
                ? 'bg-white text-[#15803D]'
                : 'bg-[#15803D] text-white'
            }`}
          >
            A
          </span>
          <span>From</span>
        </button>

        <button
          type="button"
          onClick={() => onActivePinChange('to')}
          className={`h-8 px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 shadow-sm border transition-all cursor-pointer ${
            activePin === 'to'
              ? 'bg-[#DC2626] border-[#DC2626] text-white'
              : 'bg-white/95 border-[#DCE6F5] text-[#0A2E6E] hover:bg-white'
          }`}
        >
          <span
            className={`w-4 h-4 rounded-full text-[9.5px] font-extrabold flex items-center justify-center ${
              activePin === 'to'
                ? 'bg-white text-[#DC2626]'
                : 'bg-[#DC2626] text-white'
            }`}
          >
            B
          </span>
          <span>To</span>
        </button>
      </div>

      {/* Bottom status / distance badge */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 z-[900] flex items-center justify-between gap-2 pointer-events-none">
        {distanceInfo ? (
          <button
            type="button"
            onClick={() =>
              onDistanceComputed?.(distanceInfo.km, distanceInfo.mode, true)
            }
            title="Click to apply this distance"
            className="pointer-events-auto h-7 px-2.5 rounded-lg bg-[#0A2E6E]/92 hover:bg-[#0A2E6E] text-white text-[11px] font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer tabular-nums"
          >
            {routeLoading ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Navigation className="w-3 h-3 text-[#93C5FD]" />
            )}
            <span>
              {distanceInfo.mode === 'road' ? 'Road' : 'Direct'}: {distanceInfo.km} KM
            </span>
          </button>
        ) : (
          <div className="pointer-events-auto h-7 px-2.5 rounded-lg bg-white/95 border border-[#DCE6F5] text-[#0A2E6E] text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-sm">
            <MapPin
              className={`w-3 h-3 ${
                activePin === 'from' ? 'text-[#15803D]' : 'text-[#DC2626]'
              }`}
            />
            <span>
              Tap map to place{' '}
              <strong>{activePin === 'from' ? 'From (A)' : 'To (B)'}</strong> pin
            </span>
          </div>
        )}

        {(fromCoords || toCoords) && (
          <button
            type="button"
            onClick={handleFitBounds}
            title="Center map on pins"
            className="pointer-events-auto h-7 px-2 rounded-lg bg-white/95 hover:bg-white border border-[#DCE6F5] text-[#0A2E6E] text-[11px] font-bold inline-flex items-center gap-1 shadow-sm cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5 text-[#0B6EF3]" />
            <span>Fit</span>
          </button>
        )}
      </div>
    </div>
  );
}

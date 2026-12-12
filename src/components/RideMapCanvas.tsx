import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { Navigation, Clock, Route } from 'lucide-react';
import { AppearanceMode, RouteStop } from '../types/vtc';

interface RideMapCanvasProps {
  pickup: RouteStop;
  dropoff: RouteStop;
  accentColor: string;
  distanceKm: number;
  durationMin: number;
  etaMinutes: number;
  isOnline: boolean;
  compact?: boolean;
  fullBleed?: boolean;
  appearanceMode?: AppearanceMode;
  bottomInsetPx?: number;
  topInsetPx?: number;
  hideOverlays?: boolean;
  isHourly?: boolean;
}

// In-memory cache of OSRM driving geometries so repeated route views render instantaneously
const osrmRouteCache = new Map<string, [number, number][]>();

function fallbackLatLng(stop: RouteStop, isDropoff: boolean): [number, number] {
  if (typeof stop.lat === 'number' && typeof stop.lng === 'number') {
    return [stop.lat, stop.lng];
  }
  // Map legacy normalized x/y (0..100) into Paris metropolitan coordinates cleanly
  const lat = 48.94 - (stop.y / 100) * 0.19;
  const lng = 2.18 + (stop.x / 100) * 0.34;
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    return [lat, lng];
  }
  return isDropoff ? [48.8719, 2.3075] : [48.8707, 2.332];
}

function buildSmoothCurve(
  start: [number, number],
  end: [number, number]
): [number, number][] {
  const pts: [number, number][] = [];
  const dLat = end[0] - start[0];
  const dLng = end[1] - start[1];
  const midLat = (start[0] + end[0]) / 2 + dLng * 0.14;
  const midLng = (start[1] + end[1]) / 2 - dLat * 0.14;

  const steps = 22;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const inv = 1 - t;
    const lat = inv * inv * start[0] + 2 * inv * t * midLat + t * t * end[0];
    const lng = inv * inv * start[1] + 2 * inv * t * midLng + t * t * end[1];
    pts.push([lat, lng]);
  }
  return pts;
}

function buildCarIcon(angleDeg: number, accentColor: string, isDark: boolean) {
  const stroke = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.22)';
  return L.divIcon({
    className: 'korsa-leaflet-div-icon',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `
      <div style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;transform:rotate(${angleDeg}deg);filter:drop-shadow(0 3px 6px rgba(0,0,0,0.45));pointer-events:none;">
        <svg width="18" height="28" viewBox="0 0 24 38" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="3" y="2" width="18" height="34" rx="7" fill="#F8FAFC" stroke="${stroke}" stroke-width="1.2"/>
          <rect x="5.2" y="8" width="13.6" height="6.5" rx="2.2" fill="#1E293B"/>
          <rect x="5.5" y="23.5" width="13" height="5" rx="2" fill="#334155"/>
          <rect x="6" y="15.2" width="12" height="7.5" rx="1.6" fill="#E2E8F0"/>
          <circle cx="6.2" cy="3.8" r="1.1" fill="${accentColor}"/>
          <circle cx="17.8" cy="3.8" r="1.1" fill="${accentColor}"/>
        </svg>
      </div>
    `,
  });
}

export const RideMapCanvas: React.FC<RideMapCanvasProps> = React.memo(
  ({
    pickup,
    dropoff,
    accentColor,
    distanceKm,
    durationMin,
    etaMinutes,
    isOnline,
    compact = false,
    fullBleed = false,
    appearanceMode = 'dark',
    bottomInsetPx = 28,
    topInsetPx = 28,
    hideOverlays = false,
    isHourly = false,
  }) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<L.Map | null>(null);
    const tileLayerRef = useRef<L.TileLayer | null>(null);
    const overlayGroupRef = useRef<L.LayerGroup | null>(null);

    const isDark = appearanceMode !== 'light';
    const startCoords = useMemo(() => fallbackLatLng(pickup, false), [pickup]);
    const endCoords = useMemo(() => fallbackLatLng(dropoff, true), [dropoff]);

    const [routeCoords, setRouteCoords] = useState<[number, number][]>(() =>
      buildSmoothCurve(startCoords, endCoords)
    );

    // Fetch real street geometry from OpenStreetMap OSRM with instant smooth fallback
    useEffect(() => {
      if (isHourly) {
        setRouteCoords([startCoords]);
        return;
      }

      const fallback = buildSmoothCurve(startCoords, endCoords);
      setRouteCoords(fallback);

      const cacheKey = `${startCoords[0].toFixed(4)},${startCoords[1].toFixed(4)}->${endCoords[0].toFixed(4)},${endCoords[1].toFixed(4)}`;
      const cached = osrmRouteCache.get(cacheKey);
      if (cached) {
        setRouteCoords(cached);
        return;
      }

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 3500);

      fetch(
        `https://router.project-osrm.org/route/v1/driving/${startCoords[1]},${startCoords[0]};${endCoords[1]},${endCoords[0]}?overview=full&geometries=geojson`,
        { signal: controller.signal }
      )
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          const coords = data?.routes?.[0]?.geometry?.coordinates;
          if (Array.isArray(coords) && coords.length >= 2) {
            const latLngs: [number, number][] = coords.map(
              ([lng, lat]: [number, number]) => [lat, lng]
            );
            osrmRouteCache.set(cacheKey, latLngs);
            setRouteCoords(latLngs);
          }
        })
        .catch(() => {
          // Keep smooth fallback polyline silently if offline or rate-limited
        })
        .finally(() => {
          window.clearTimeout(timeoutId);
        });

      return () => {
        window.clearTimeout(timeoutId);
        controller.abort();
      };
    }, [startCoords, endCoords, isHourly]);

    // Initialize Leaflet Map once
    useEffect(() => {
      if (!containerRef.current || mapRef.current) return;

      const map = L.map(containerRef.current, {
        center: startCoords,
        zoom: 13,
        zoomControl: false,
        attributionControl: false,
        preferCanvas: true,
        zoomSnap: 0.25,
      });

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      overlayGroupRef.current = group;

      const resizeObserver = new ResizeObserver(() => {
        map.invalidateSize({ animate: false });
      });
      resizeObserver.observe(containerRef.current);

      return () => {
        resizeObserver.disconnect();
        map.remove();
        mapRef.current = null;
        tileLayerRef.current = null;
        overlayGroupRef.current = null;
      };
    }, []);

    // Switch CARTO basemap tiles seamlessly when appearanceMode changes
    useEffect(() => {
      const map = mapRef.current;
      if (!map) return;

      if (tileLayerRef.current) {
        map.removeLayer(tileLayerRef.current);
      }

      const tileUrl = isDark
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

      const layer = L.tileLayer(tileUrl, {
        subdomains: 'abcd',
        maxZoom: 19,
        crossOrigin: true,
      }).addTo(map);

      tileLayerRef.current = layer;
    }, [isDark]);

    // Render route polyline, custom Uber/Apple-grade markers, nearby cars & responsive camera bounds
    useEffect(() => {
      const map = mapRef.current;
      const group = overlayGroupRef.current;
      if (!map || !group) return;

      group.clearLayers();

      const mainLineColor = isDark ? '#F8FAFC' : '#0F172A';
      const glowColor = accentColor === '#111315' ? '#10B981' : accentColor;

      if (!isHourly && routeCoords.length >= 2) {
        L.polyline(routeCoords, {
          color: glowColor,
          weight: 8,
          opacity: isDark ? 0.28 : 0.22,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(group);

        L.polyline(routeCoords, {
          color: mainLineColor,
          weight: 3.6,
          opacity: 0.96,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(group);
      }

      // Nearby active VTC vehicles hovering near pickup
      if (isOnline) {
        const nearbyOffsets: { dLat: number; dLng: number; angle: number }[] = [
          { dLat: 0.0028, dLng: 0.0036, angle: 138 },
          { dLat: -0.0021, dLng: 0.0044, angle: 28 },
          { dLat: 0.0018, dLng: -0.0038, angle: -46 },
        ];
        nearbyOffsets.forEach((car) => {
          L.marker([startCoords[0] + car.dLat, startCoords[1] + car.dLng], {
            icon: buildCarIcon(car.angle, glowColor, isDark),
            interactive: false,
            zIndexOffset: 200,
          }).addTo(group);
        });
      }

      // Pickup marker + dark floating ETA badge (matching the screenshot callout)
      const etaLabel = isOnline ? `${etaMinutes} min` : 'Réserv.';
      const pickupBg = isDark ? '#FFFFFF' : '#0F172A';
      const pickupDot = isDark ? '#0F172A' : '#FFFFFF';
      const pillBg = isDark ? 'rgba(17, 19, 24, 0.92)' : 'rgba(255, 255, 255, 0.95)';
      const pillText = isDark ? '#FFFFFF' : '#0F172A';
      const pillBorder = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.12)';

      const pickupIcon = L.divIcon({
        className: 'korsa-leaflet-div-icon',
        iconSize: [96, 48],
        iconAnchor: [12, 12],
        html: `
          <div style="position:relative;display:inline-flex;flex-direction:column;align-items:flex-start;pointer-events:none;">
            <div style="width:22px;height:22px;border-radius:9999px;background:${pickupBg};box-shadow:0 4px 14px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;">
              <div style="width:7px;height:7px;border-radius:9999px;background:${pickupDot};"></div>
            </div>
            <div style="margin-top:5px;margin-left:8px;padding:3px 9px;border-radius:8px;background:${pillBg};color:${pillText};border:1px solid ${pillBorder};font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;line-height:1.2;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,0.35);">
              ${etaLabel}
            </div>
          </div>
        `,
      });

      L.marker(startCoords, {
        icon: pickupIcon,
        interactive: false,
        zIndexOffset: 450,
      }).addTo(group);

      // Dropoff square marker (matching the crisp square destination pin in the screenshot)
      if (!isHourly) {
        const dropIcon = L.divIcon({
          className: 'korsa-leaflet-div-icon',
          iconSize: [22, 22],
          iconAnchor: [11, 11],
          html: `
            <div style="width:20px;height:20px;border-radius:5px;background:${pickupBg};box-shadow:0 4px 14px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;pointer-events:none;">
              <div style="width:7px;height:7px;border-radius:1.5px;background:${glowColor};"></div>
            </div>
          `,
        });

        L.marker(endCoords, {
          icon: dropIcon,
          interactive: false,
          zIndexOffset: 440,
        }).addTo(group);
      }

      // Fit camera bounds so pickup, route & dropoff sit cleanly above bottom sheet
      map.invalidateSize({ animate: false });
      const padBottom = fullBleed ? bottomInsetPx : 32;
      const padTop = fullBleed ? topInsetPx : 42;

      if (isHourly || (Math.abs(startCoords[0] - endCoords[0]) < 0.001 && Math.abs(startCoords[1] - endCoords[1]) < 0.001)) {
        map.setView(startCoords, 13.5, { animate: false });
        if (fullBleed && padBottom > 120) {
          map.panBy([0, Math.round(padBottom * 0.36)], { animate: false });
        }
      } else {
        const bounds = L.latLngBounds([startCoords, endCoords, ...routeCoords]);
        map.fitBounds(bounds, {
          paddingTopLeft: [28, padTop],
          paddingBottomRight: [28, padBottom],
          maxZoom: 14.5,
          animate: false,
        });
      }
    }, [
      routeCoords,
      startCoords,
      endCoords,
      accentColor,
      etaMinutes,
      isOnline,
      isDark,
      fullBleed,
      bottomInsetPx,
      topInsetPx,
      isHourly,
    ]);

    const heightClass = fullBleed
      ? 'h-full w-full'
      : compact
      ? 'h-48 w-full rounded-2xl border border-white/10'
      : 'h-64 md:h-72 w-full rounded-2xl border border-white/10';

    return (
      <div
        className={`relative overflow-hidden select-none ${heightClass} ${
          isDark ? 'bg-[#14171F]' : 'bg-[#ECEEF2]'
        }`}
      >
        <div
          ref={containerRef}
          className={`korsa-leaflet-map w-full h-full ${
            isDark ? 'is-dark' : 'is-light'
          }`}
        />

        {/* Soft gradient vignette blending map edges into bottom sheet / theme */}
        {fullBleed && (
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-20 z-[400]"
            style={{
              background: isDark
                ? 'linear-gradient(to bottom, rgba(12,14,19,0.55), transparent)'
                : 'linear-gradient(to bottom, rgba(236,238,242,0.6), transparent)',
            }}
          />
        )}

        {/* Compact OpenStreetMap / CARTO attribution badge */}
        <div
          className={`pointer-events-none absolute z-[401] px-2 py-0.5 rounded-md text-[9px] font-medium backdrop-blur-sm ${
            fullBleed ? 'left-3' : 'right-2 bottom-2'
          } ${
            isDark
              ? 'bg-black/45 text-white/60'
              : 'bg-white/75 text-slate-600'
          }`}
          style={
            fullBleed
              ? { bottom: `${Math.max(12, bottomInsetPx + 8)}px` }
              : undefined
          }
        >
          © OpenStreetMap · CARTO
        </div>

        {/* Standard floating HUD overlays when not in fullBleed custom reservation shell */}
        {!fullBleed && !hideOverlays && (
          <>
            <div className="absolute top-3 left-3 right-3 z-[402] flex items-center justify-between gap-2 pointer-events-none">
              <div className="studio-surface-elevated rounded-xl px-3 py-1.5 flex items-center gap-2 text-xs">
                <Navigation
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: accentColor }}
                />
                <span className="font-medium text-white truncate max-w-[125px]">
                  {pickup.shortLabel}
                </span>
                <span className="text-slate-400" aria-hidden="true">
                  →
                </span>
                <span className="font-medium text-white truncate max-w-[125px]">
                  {dropoff.shortLabel}
                </span>
              </div>

              <div className="studio-surface-elevated rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 text-xs font-mono tabular-nums text-slate-200 shrink-0">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>{isOnline ? `${etaMinutes} min` : 'Hors ligne'}</span>
              </div>
            </div>

            <div className="absolute bottom-3 left-3 z-[402] studio-surface-elevated rounded-xl px-3 py-1.5 flex items-center gap-3 text-xs text-slate-200 pointer-events-none">
              <span className="flex items-center gap-1.5 font-mono tabular-nums">
                <Route className="w-3.5 h-3.5 text-slate-400" />
                {distanceKm.toFixed(1)} km
              </span>
              <span className="text-slate-500" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums">
                {durationMin} min trajet
              </span>
            </div>
          </>
        )}
      </div>
    );
  }
);

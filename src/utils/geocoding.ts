import { PARIS_STOPS } from '../data/presets';
import { RouteStop } from '../types/vtc';

export interface GeocodedPlace {
  id: string;
  label: string;
  shortLabel: string;
  district: string;
  lat: number;
  lng: number;
  isAirport?: 'cdg' | 'orly';
  source: 'preset' | 'photon' | 'nominatim' | 'gps';
}

function detectAirport(text: string): 'cdg' | 'orly' | undefined {
  const lower = text.toLowerCase();
  if (
    lower.includes('charles de gaulle') ||
    lower.includes('charles-de-gaulle') ||
    lower.includes('roissy') ||
    /\bcdg\b/.test(lower)
  ) {
    return 'cdg';
  }
  if (/\borly\b/.test(lower)) {
    return 'orly';
  }
  return undefined;
}

export function placeToRouteStop(
  place: GeocodedPlace,
  role: 'pickup' | 'dropoff' = 'pickup'
): RouteStop {
  return {
    id: place.id,
    label: place.label,
    shortLabel: place.shortLabel,
    district: place.district,
    x: role === 'pickup' ? 35 : 70,
    y: role === 'pickup' ? 45 : 30,
    lat: place.lat,
    lng: place.lng,
    isAirport: place.isAirport || detectAirport(place.label),
  };
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number;
    name?: string;
    housenumber?: string;
    street?: string;
    district?: string;
    city?: string;
    postcode?: string;
    country?: string;
  };
}

function formatPhotonFeature(f: PhotonFeature, idx: number): GeocodedPlace | null {
  const coords = f.geometry?.coordinates;
  if (!coords || coords.length < 2) return null;
  const [lng, lat] = coords;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const p = f.properties || {};
  const streetLine = [p.housenumber, p.street].filter(Boolean).join(' ').trim();
  const primary = (p.name || streetLine || p.city || 'Adresse').trim();
  const cityPart = [p.postcode, p.city || p.district].filter(Boolean).join(' ').trim();
  const label = cityPart && !primary.toLowerCase().includes((p.city || '').toLowerCase())
    ? `${primary}, ${cityPart}`
    : primary;
  const district = p.district || p.city || p.country || 'Île-de-France';

  return {
    id: `photon-${p.osm_id || idx}-${lat.toFixed(4)}`,
    label,
    shortLabel: primary.slice(0, 38),
    district,
    lat,
    lng,
    isAirport: detectAirport(`${primary} ${label}`),
    source: 'photon',
  };
}

export async function searchOsmAddresses(
  rawQuery: string,
  signal?: AbortSignal
): Promise<GeocodedPlace[]> {
  const q = rawQuery.trim();
  const lower = q.toLowerCase();

  const presetMatches: GeocodedPlace[] = PARIS_STOPS.filter((s) => {
    if (!q) return true;
    return (
      s.label.toLowerCase().includes(lower) ||
      s.shortLabel.toLowerCase().includes(lower) ||
      s.district.toLowerCase().includes(lower) ||
      (s.id === 'cdg' && (lower.includes('cdg') || lower.includes('roissy'))) ||
      (s.id === 'orly' && lower.includes('orly'))
    );
  })
    .slice(0, q ? 3 : 6)
    .map((s) => ({
      id: s.id,
      label: s.label,
      shortLabel: s.shortLabel,
      district: s.district,
      lat: s.lat ?? 48.8566,
      lng: s.lng ?? 2.3522,
      isAirport: s.isAirport,
      source: 'preset',
    }));

  if (q.length < 3) {
    return presetMatches;
  }

  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
      q
    )}&lang=fr&limit=5&lat=48.8566&lon=2.3522`;
    const res = await fetch(url, { signal });
    if (res.ok) {
      const json = (await res.json()) as { features?: PhotonFeature[] };
      const photonPlaces = (json.features || [])
        .map((f, i) => formatPhotonFeature(f, i))
        .filter((x): x is GeocodedPlace => Boolean(x));

      const seen = new Set(presetMatches.map((m) => m.shortLabel.toLowerCase()));
      const merged = [...presetMatches];
      for (const item of photonPlaces) {
        const key = item.shortLabel.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(item);
        }
      }
      return merged.slice(0, 6);
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return presetMatches;
    }
  }

  // Fallback to Nominatim OSM
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
      q
    )}&limit=4&accept-language=fr`;
    const res = await fetch(nomUrl, { signal });
    if (res.ok) {
      const rows = (await res.json()) as Array<{
        place_id: number;
        display_name: string;
        lat: string;
        lon: string;
      }>;
      const nomPlaces: GeocodedPlace[] = rows
        .map((r): GeocodedPlace | null => {
          const lat = Number(r.lat);
          const lng = Number(r.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
          const parts = r.display_name.split(',').map((p) => p.trim());
          const shortLabel = parts.slice(0, 2).join(', ') || r.display_name;
          return {
            id: `nom-${r.place_id}`,
            label: parts.slice(0, 3).join(', '),
            shortLabel: shortLabel.slice(0, 42),
            district: parts[2] || parts[1] || 'France',
            lat,
            lng,
            isAirport: detectAirport(r.display_name),
            source: 'nominatim',
          };
        })
        .filter((x): x is GeocodedPlace => x !== null);
      return [...presetMatches, ...nomPlaces].slice(0, 6);
    }
  } catch {
    // Offline or aborted fallback
  }

  return presetMatches;
}

export async function reverseGeocodeCoords(
  lat: number,
  lng: number
): Promise<GeocodedPlace> {
  try {
    const res = await fetch(
      `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&lang=fr`
    );
    if (res.ok) {
      const json = (await res.json()) as { features?: PhotonFeature[] };
      const first = json.features?.[0];
      if (first) {
        const formatted = formatPhotonFeature(first, 0);
        if (formatted) {
          return { ...formatted, source: 'gps', lat, lng };
        }
      }
    }
  } catch {
    // Fallback to raw coordinates label
  }

  return {
    id: `gps-${lat.toFixed(4)}-${lng.toFixed(4)}`,
    label: `Ma position GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
    shortLabel: 'Ma position actuelle',
    district: 'GPS',
    lat,
    lng,
    source: 'gps',
  };
}

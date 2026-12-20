import { logger } from '../lib/logger';

export interface ReverseResult {
  pincode: string | null;
  city: string | null;
  state: string | null;
  line1: string | null;
  displayName: string | null;
}

/**
 * GPS coordinates -> address, using free OpenStreetMap geocoders: Nominatim first, then Photon.
 * Nominatim often refuses requests from shared hosting addresses, so one provider alone is not enough.
 * Its usage policy asks for an identifying User-Agent and light use (about 1 request/second),
 * which the route-level rate limit and the in-memory cache below respect.
 */
const cache = new Map<string, { at: number; value: ReverseResult }>();
const TTL_MS = 24 * 60 * 60 * 1000;
const HEADERS = { 'User-Agent': 'SabjiiLeLo/1.0 (sabjiilelo@gmail.com)', Accept: 'application/json' };

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error(`Geocoder returned ${res.status}`);
  return (await res.json()) as T;
}

const sixDigits = (raw: string | undefined) => {
  const pin = (raw ?? '').replace(/\s+/g, '');
  return /^\d{6}$/.test(pin) ? pin : null;
};

async function nominatim(lat: number, lng: number): Promise<ReverseResult> {
  const data = await getJson<{ display_name?: string; address?: Record<string, string> }>(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=19&accept-language=en&lat=${lat}&lon=${lng}`,
  );
  if (!data.address) throw new Error('Geocoder found nothing');
  const a = data.address;
  return {
    pincode: sixDigits(a.postcode),
    city: a.city ?? a.town ?? a.village ?? a.county ?? a.state_district ?? null,
    state: a.state ?? null,
    line1:
      [a.house_number, a.road ?? a.pedestrian ?? a.footway ?? a.residential, a.neighbourhood ?? a.suburb ?? a.quarter ?? a.city_district ?? a.village]
        .filter(Boolean)
        .join(', ') ||
      (data.display_name ? data.display_name.split(',').slice(0, 2).join(',').trim() : null),
    displayName: data.display_name ?? null,
  };
}

async function photon(lat: number, lng: number): Promise<ReverseResult> {
  const data = await getJson<{ features?: { properties: Record<string, string> }[] }>(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&limit=1&lang=en`);
  const a = data.features?.[0]?.properties;
  if (!a) throw new Error('Geocoder found nothing');
  const unique = (parts: (string | undefined)[]) => [...new Set(parts.filter(Boolean))].join(', ') || null;
  return {
    pincode: sixDigits(a.postcode),
    city: a.city ?? a.county ?? a.district ?? null,
    state: a.state ?? null,
    line1: unique([a.housenumber, a.street ?? a.name, a.locality ?? a.district]),
    displayName: unique([a.name, a.street, a.district, a.city, a.state, a.postcode]),
  };
}

export async function reverseGeocode(lat: number, lng: number): Promise<ReverseResult> {
  // ~11 m grid: only near-identical pins reuse an answer, so moving the pin to another street re-looks-up.
  const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;

  const value = await nominatim(lat, lng).catch((err) => {
    logger.warn({ err }, 'nominatim reverse geocode failed, trying photon');
    return photon(lat, lng);
  });
  if (cache.size > 500) cache.clear();
  cache.set(key, { at: Date.now(), value });
  return value;
}

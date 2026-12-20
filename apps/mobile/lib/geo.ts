import { Linking } from 'react-native';
import * as Location from 'expo-location';
import type { LocateResult } from '@sabjiilelo/shared';
import { api } from './api';
import { confirm } from '../components/confirm';

export class GeoError extends Error {}

/** Resolves to null if the promise fails or takes longer than `ms`. */
const within = <T,>(p: Promise<T>, ms: number): Promise<T | null> =>
  new Promise((resolve) => {
    const t = setTimeout(() => resolve(null), ms);
    p.then(resolve, () => resolve(null)).finally(() => clearTimeout(t));
  });

/**
 * Reads the phone's GPS position.
 * Throws GeoError with a friendly message when permission is denied, GPS is off, or no fix arrives.
 */
export async function getPosition(): Promise<{ lat: number; lng: number }> {
  let perm = await Location.getForegroundPermissionsAsync();
  if (perm.status !== 'granted') perm = await Location.requestForegroundPermissionsAsync();
  if (perm.status !== 'granted') {
    if (!perm.canAskAgain) {
      const open = await confirm({
        title: 'Location access is off',
        message: 'Allow location for Sabjii Le Lo in your phone settings to find your pincode automatically.',
        confirmText: 'Open settings',
        icon: 'location-outline',
      });
      if (open) Linking.openSettings().catch(() => undefined);
    }
    throw new GeoError('Location permission was not given. You can type your pincode instead.');
  }
  if (!(await Location.hasServicesEnabledAsync())) {
    throw new GeoError('Please turn on GPS / location services and try again.');
  }

  // A recent, reasonably accurate fix is instant. Otherwise wait for a new one, but never forever:
  // indoors a phone can take very long, so an older fix is the last resort.
  const pos =
    (await within(Location.getLastKnownPositionAsync({ maxAge: 60_000, requiredAccuracy: 100 }), 2000)) ??
    (await within(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), 12_000)) ??
    (await within(Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000 }), 2000));
  if (!pos) throw new GeoError("Couldn't get your position. Move to an open area or enter your pincode.");
  return { lat: pos.coords.latitude, lng: pos.coords.longitude };
}

/** The phone's own geocoder: fast, and not affected by the limits of the free service our server uses. */
async function lookupOnDevice(lat: number, lng: number): Promise<LocateResult | null> {
  const found = await within(Location.reverseGeocodeAsync({ latitude: lat, longitude: lng }), 5000);
  const a = found?.[0];
  if (!a) return null;
  const pin = (a.postalCode ?? '').replace(/\s+/g, '');
  const street = [a.name, a.street, a.district].filter((x) => x && !x.includes('+') && x !== a.postalCode);
  return {
    lat,
    lng,
    pincode: /^\d{6}$/.test(pin) ? pin : null,
    city: a.city ?? a.subregion ?? null,
    state: a.region ?? null,
    line1: [...new Set(street)].join(', ') || null,
    displayName: a.formattedAddress ?? null,
    serviceable: false,
    area: null,
  };
}

/** Coordinates -> pincode and delivery area: the phone first, our server if the phone cannot tell the pincode. */
export async function lookupLocation(lat: number, lng: number): Promise<LocateResult> {
  const local = await lookupOnDevice(lat, lng);
  try {
    if (local?.pincode) {
      const s = await api.catalog.serviceability(local.pincode);
      return { ...local, serviceable: s.serviceable, area: s.area };
    }
    return await api.catalog.locate(lat, lng);
  } catch (e) {
    // Keep whatever street details the phone found, so an address form can still be filled.
    if (local && !local.pincode) return local;
    throw e;
  }
}

export async function locateMe(): Promise<LocateResult> {
  const { lat, lng } = await getPosition();
  return lookupLocation(lat, lng);
}

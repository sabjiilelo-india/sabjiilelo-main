import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import type { LocateResult } from '@sabjiilelo/shared';
import { api } from '../lib/api';
import { GeoError, locateMe } from '../lib/geo';
import { setPickedLocation } from '../lib/pickedLocation';
import { useShop } from '../lib/shop';
import { MapPicker } from '../components/MapPicker';
import { Button, T, colors, font } from '../components/ui';
import { toast } from '../components/toast';

// Jabalpur, used only when we have nothing better to start from.
const FALLBACK = { lat: 23.1815, lng: 79.9864 };

/**
 * Pick the exact delivery spot by moving the map under the pin.
 * target=area   sets the delivery area for browsing;
 * target=address hands the pin back to the address form.
 */
export default function MapPick() {
  const { target = 'area', first, lat, lng } = useLocalSearchParams<{ target?: 'area' | 'address'; first?: string; lat?: string; lng?: string }>();
  const { coords, setLocation } = useShop();
  const qc = useQueryClient();
  const [start, setStart] = useState<{ lat: number; lng: number } | null>(null);
  const [mapKey, setMapKey] = useState(0);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [result, setResult] = useState<LocateResult | null>(null);
  const [looking, setLooking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const seq = useRef(0);
  // The map reports the same spot repeatedly; ignore moves under ~5 m so we don't repeat the lookup.
  const onMove = (la: number, ln: number) =>
    setPin((p) => (p && Math.abs(p.lat - la) < 0.00005 && Math.abs(p.lng - ln) < 0.00005 ? p : { lat: la, lng: ln }));

  // Starting point: a position passed in, else the last saved pin, else the phone's GPS, else a default.
  useEffect(() => {
    const given = lat && lng ? { lat: Number(lat), lng: Number(lng) } : null;
    if (given && Number.isFinite(given.lat) && Number.isFinite(given.lng)) return setStart(given);
    if (coords) return setStart(coords);
    locateMe()
      .then((r) => setStart({ lat: r.lat, lng: r.lng }))
      .catch(() => setStart(FALLBACK));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Look up the address under the pin once it has stopped moving.
  useEffect(() => {
    if (!pin) return;
    const id = ++seq.current;
    setLooking(true);
    const t = setTimeout(async () => {
      try {
        const r = await api.catalog.locate(pin.lat, pin.lng);
        if (id !== seq.current) return;
        setResult(r);
        setError(null);
      } catch (e) {
        if (id !== seq.current) return;
        setResult(null);
        setError((e as Error).message);
      } finally {
        if (id === seq.current) setLooking(false);
      }
    }, 700);
    return () => clearTimeout(t);
  }, [pin]);

  async function recentre() {
    setLocating(true);
    try {
      const r = await locateMe();
      setStart({ lat: r.lat, lng: r.lng });
      setMapKey((k) => k + 1); // remount the map at the new position
    } catch (e) {
      toast.error(e instanceof GeoError ? e.message : 'Could not get your location');
    } finally {
      setLocating(false);
    }
  }

  function confirm() {
    if (!pin) return;
    if (target === 'address') {
      // The pin itself is what matters: use it right away, with whatever address details the lookup has found (if any).
      const known = result && !looking ? result : null;
      setPickedLocation({
        pincode: null, city: null, state: null, line1: null, displayName: null, serviceable: false, area: null,
        ...known,
        lat: pin.lat,
        lng: pin.lng,
      });
      return router.back();
    }
    if (!result) return;
    if (!result.serviceable || !result.area || !result.pincode) return;
    setLocation(result.area, result.pincode, { lat: pin.lat, lng: pin.lng });
    qc.invalidateQueries({ queryKey: ['catalog'] });
    toast.success(`Delivering to ${result.area.name}`, `Pincode ${result.pincode}`);
    if (first) router.replace('/(customer)');
    else router.back();
  }

  const unserviceable = !!result && !result.serviceable;
  // Address pins can be confirmed as soon as the pin is placed; browsing-area pins need a successful, serviceable lookup.
  const canConfirm = target === 'address' ? !!pin : !!result && !looking && result.serviceable;

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <Stack.Screen options={{ title: 'Pin your delivery location' }} />
      {start ? (
        <MapPicker key={mapKey} lat={start.lat} lng={start.lng} onMove={onMove} style={{ flex: 1 }} />
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <ActivityIndicator color={colors.primary} />
          <T v="small">Finding your location…</T>
        </View>
      )}

      <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, gap: 10, borderTopWidth: 1, borderTopColor: colors.line }}>
        <T v="tiny" style={{ fontFamily: font.medium }}>
          Move the map so the pin sits on your door
        </T>
        {looking || !pin ? (
          <T style={{ color: colors.muted }}>Finding address…</T>
        ) : error ? (
          <T style={{ color: colors.danger }}>{error}</T>
        ) : result ? (
          <View>
            <T style={{ fontFamily: font.semibold, color: colors.ink }} numberOfLines={2}>
              {result.line1 ?? result.displayName ?? 'Selected location'}
            </T>
            <T v="small" numberOfLines={1}>
              {[result.city, result.pincode].filter(Boolean).join(' – ')}
            </T>
            {unserviceable && <T style={{ color: colors.danger, marginTop: 4 }}>{target === 'address' ? "We don't deliver here yet, but you can still save it." : "We're not delivering here yet. Move the pin to a covered area."}</T>}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title="" icon="locate" variant="secondary" loading={locating} onPress={recentre} style={{ width: 56 }} />
          <Button title="Confirm location" size="lg" disabled={!canConfirm} onPress={confirm} style={{ flex: 1 }} />
        </View>
      </View>
    </View>
  );
}

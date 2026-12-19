import { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Switch } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '@sabjiilelo/api-client';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { GeoError, locateMe } from '../lib/geo';
import { useShop } from '../lib/shop';
import { takePickedLocation } from '../lib/pickedLocation';
import { Button, Chip, Input, Row, Screen, T, colors } from '../components/ui';
import { ToastHost, toast } from '../components/toast';

export default function AddressForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { user } = useAuth();
  const { area, pincode } = useShop();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: qk.addresses, queryFn: api.me.addresses });
  const existing = list.data?.find((a) => a.id === id);
  const [f, setF] = useState({
    label: existing?.label ?? 'Home',
    name: existing?.name ?? user?.name ?? '',
    phone: existing?.phone ?? user?.phone ?? '',
    line1: existing?.line1 ?? '',
    landmark: existing?.landmark ?? '',
    city: existing?.city ?? area?.city ?? '',
    pincode: existing?.pincode ?? pincode ?? '',
    isDefault: existing?.isDefault ?? false,
  });
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(existing?.lat != null && existing?.lng != null ? { lat: existing.lat, lng: existing.lng } : null);

  // The street text we filled in ourselves, so a new pin can replace it without wiping what the customer typed.
  const autoLine1 = useRef('');
  const nextLine1 = (cur: string, found: string | null) => {
    if (found && (!cur || cur === autoLine1.current)) {
      autoLine1.current = found;
      return found;
    }
    return cur;
  };

  // Coming back from the map screen with a pin: fill the pin, pincode, city and (if still empty) the street.
  useFocusEffect(
    useCallback(() => {
      const r = takePickedLocation();
      if (!r) return;
      setCoords({ lat: r.lat, lng: r.lng });
      setF((s) => ({ ...s, pincode: r.pincode ?? s.pincode, city: r.city ?? s.city, line1: nextLine1(s.line1, r.line1) }));
      r.pincode && !r.serviceable
        ? toast.error("We don't deliver here yet", `Pincode ${r.pincode} is not serviceable right now`)
        : toast.success(r.serviceable ? 'Yes, we deliver here!' : 'Pin saved', 'Add your house / flat number');
    }, []),
  );
  const [locating, setLocating] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));

  // Fill pincode, city and (if still empty) the street from where the customer is standing.
  async function fillFromGps() {
    setLocating(true);
    try {
      const r = await locateMe();
      setCoords({ lat: r.lat, lng: r.lng });
      setF((s) => ({ ...s, pincode: r.pincode ?? s.pincode, city: r.city ?? s.city, line1: nextLine1(s.line1, r.line1) }));
      toast.success(r.serviceable ? 'Yes, we deliver here!' : 'Location filled in', r.line1 ? 'Add your house / flat number' : 'Add your house number and street');
    } catch (e) {
      toast.error(e instanceof GeoError ? e.message : 'Could not get your location');
    } finally {
      setLocating(false);
    }
  }
  const [triedSave, setTriedSave] = useState(false);
  const errs = {
    name: f.name.trim().length < 2 ? 'Receiver name is required' : null,
    phone: !/^[6-9]\d{9}$/.test(f.phone.trim()) ? 'Enter a valid 10-digit mobile number' : null,
    line1: f.line1.trim().length < 1 ? 'Enter your house / flat number' : null,
    city: f.city.trim().length < 2 ? 'Enter your city' : null,
    pincode: !/^\d{6}$/.test(f.pincode.trim()) ? 'Enter a valid 6-digit pincode' : null,
  };
  const show = (k: keyof typeof errs) => (triedSave ? errs[k] : null);
  function submit() {
    setTriedSave(true);
    const hints: Record<keyof typeof errs, string> = {
      name: 'Enter the name of the person who will receive the order',
      phone: 'We call this number at delivery',
      line1: 'e.g. 4819/80, Flat 12, Napier Town',
      city: 'Enter the city you want delivery in',
      pincode: 'Pincode must be 6 digits',
    };
    const first = (Object.keys(errs) as (keyof typeof errs)[]).find((k) => errs[k]);
    if (first) return toast.error(errs[first]!, hints[first]);
    save.mutate();
  }
  const save = useMutation({
    mutationFn: () => (id ? api.me.updateAddress(id, { ...f, ...coords }) : api.me.createAddress({ ...f, ...coords })),
    onSuccess: (a) => {
      qc.invalidateQueries({ queryKey: qk.addresses });
      qc.invalidateQueries({ queryKey: ['me', 'quote'] });
      a.serviceable ? toast.success('Address saved', 'Your delivery address is updated') : toast.error("Saved, but we don't deliver here yet", 'This pincode is not serviceable right now');
      router.back();
    },
    onError: (e) => toast.error('Could not save address', (e as Error).message),
  });

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={[]}>
        <Button
          title={coords ? 'Move pin on map' : 'Pin exact location on map'}
          icon="map"
          variant="secondary"
          onPress={() => router.push({ pathname: '/map-pick', params: { target: 'address', ...(coords ? { lat: String(coords.lat), lng: String(coords.lng) } : {}) } })}
          style={{ marginBottom: 10 }}
        />
        <Button title={locating ? 'Finding you…' : 'Use my current location'} icon="locate" variant="secondary" loading={locating} onPress={fillFromGps} style={{ marginBottom: 16 }} />
        {coords && (
          <T v="tiny" style={{ marginBottom: 12 }}>
            📍 Pin set ({coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}). The delivery partner will navigate to this exact spot.
          </T>
        )}
        <Row style={{ gap: 8, marginBottom: 14 }}>
          {['Home', 'Work', 'Other'].map((l) => (
            <Chip key={l} label={l} active={f.label === l} onPress={() => set('label')(l)} />
          ))}
        </Row>
        <Input label="Receiver name *" placeholder="Name of the person receiving the order" autoCapitalize="words" value={f.name} onChangeText={set('name')} error={show('name')} />
        <Input label="Phone *" keyboardType="number-pad" maxLength={10} value={f.phone} onChangeText={set('phone')} error={show('phone')} />
        <Input label="House / flat no., street, area *" placeholder="e.g. 4819/80, Napier Town" value={f.line1} onChangeText={set('line1')} error={show('line1')} />
        <Input label="Landmark (optional)" value={f.landmark} onChangeText={set('landmark')} />
        <Input label="City *" value={f.city} onChangeText={set('city')} error={show('city')} />
        <Input label="Pincode *" keyboardType="number-pad" maxLength={6} value={f.pincode} onChangeText={set('pincode')} error={show('pincode')} />
        <Row style={{ justifyContent: 'space-between', marginBottom: 16 }}>
          <T>Make default address</T>
          <Switch value={f.isDefault} onValueChange={(v) => setF((s) => ({ ...s, isDefault: v }))} trackColor={{ true: colors.primary }} />
        </Row>
        <Button title="Save address" size="lg" loading={save.isPending} onPress={submit} />
      </Screen>
      <ToastHost />
    </KeyboardAvoidingView>
  );
}

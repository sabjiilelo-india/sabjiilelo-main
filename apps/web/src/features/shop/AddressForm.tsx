import { useState } from 'react';
import { LocateFixed, MapPin } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { qk } from '@sabjiilelo/api-client';
import type { Address } from '@sabjiilelo/shared';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { GeoError, locateMe } from '../../lib/geo';
import { Button, Field, Input, Modal, Toggle } from '../../components/ui';
import { toast } from '../../components/toast';
import { MapPickerPanel } from '../../components/MapPickerPanel';

export function AddressForm({ open, onClose, address, onSaved }: { open: boolean; onClose: () => void; address?: Address | null; onSaved?: (a: Address) => void }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    label: address?.label ?? 'Home',
    name: address?.name ?? user?.name ?? '',
    phone: address?.phone ?? user?.phone ?? '',
    line1: address?.line1 ?? '',
    landmark: address?.landmark ?? '',
    city: address?.city ?? '',
    pincode: address?.pincode ?? '',
    isDefault: address?.isDefault ?? false,
  });
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(address?.lat != null && address?.lng != null ? { lat: address.lat, lng: address.lng } : null);
  const [locating, setLocating] = useState(false);
  const [picking, setPicking] = useState(false);

  // Fill pincode, city and (if still empty) the street from where the customer is.
  async function fillFromGps() {
    setLocating(true);
    try {
      const r = await locateMe();
      setCoords({ lat: r.lat, lng: r.lng });
      setForm((f) => ({ ...f, pincode: r.pincode ?? f.pincode, city: r.city ?? f.city, line1: f.line1 || r.line1 || '' }));
      toast.success('Location filled in', 'Add your house / flat number to finish.');
    } catch (e) {
      toast.error(e instanceof GeoError ? e.message : 'Could not get your location');
    } finally {
      setLocating(false);
    }
  }
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const [triedSave, setTriedSave] = useState(false);
  const nameError = triedSave && form.name.trim().length < 2;
  function submit() {
    setTriedSave(true);
    if (form.name.trim().length < 2) return toast.error('Receiver name is required', 'Enter the name of the person who will receive the order');
    save.mutate();
  }
  const save = useMutation({
    mutationFn: () => (address ? api.me.updateAddress(address.id, { ...form, ...coords }) : api.me.createAddress({ ...form, ...coords })),
    onSuccess: (a) => {
      qc.invalidateQueries({ queryKey: qk.addresses });
      if (!a.serviceable) toast.info("Saved. We don't deliver to this pincode yet.");
      else toast.success('Address saved');
      onSaved?.(a);
      onClose();
    },
    onError: (e) => toast.error((e as Error).message),
  });

  if (open && picking) {
    return (
      <Modal open={open} onClose={onClose} title="Pin your delivery location">
        <MapPickerPanel
          initial={coords}
          confirmLabel="Use this location"
          onCancel={() => setPicking(false)}
          onConfirm={(r) => {
            setCoords({ lat: r.lat, lng: r.lng });
            setForm((f) => ({ ...f, pincode: r.pincode ?? f.pincode, city: r.city ?? f.city, line1: f.line1 || r.line1 || '' }));
            toast.success('Pin saved', 'Add your house / flat number to finish.');
            setPicking(false);
          }}
        />
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={address ? 'Edit address' : 'Add delivery address'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={save.isPending} onClick={submit}>
            Save address
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Button className="sm:col-span-2" variant="secondary" icon={<MapPin size={16} />} onClick={() => setPicking(true)}>
          {coords ? 'Move pin on map' : 'Pin exact location on map'}
        </Button>
        {coords && <p className="text-xs text-muted sm:col-span-2">📍 Pin set ({coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}). The delivery partner will navigate to this exact spot.</p>}
        <Button className="sm:col-span-2" variant="secondary" icon={<LocateFixed size={16} />} loading={locating} onClick={fillFromGps}>
          {locating ? 'Finding you…' : 'Use my current location'}
        </Button>
        <div className="flex gap-2 sm:col-span-2">
          {['Home', 'Work', 'Other'].map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setForm((f) => ({ ...f, label: l }))}
              className={`rounded-full border px-4 py-1.5 text-sm ${form.label === l ? 'border-primary bg-light-green text-primary' : 'border-line text-muted'}`}
            >
              {l}
            </button>
          ))}
        </div>
        <Field label="Receiver name *">
          <Input value={form.name} onChange={set('name')} placeholder="Name of the person receiving the order" aria-invalid={nameError} required />
          {nameError && <p className="mt-1 text-xs text-danger">Receiver name is required</p>}
        </Field>
        <Field label="Phone">
          <Input inputMode="numeric" maxLength={10} value={form.phone} onChange={set('phone')} />
        </Field>
        <Field label="House / flat, street, area" className="sm:col-span-2">
          <Input value={form.line1} onChange={set('line1')} />
        </Field>
        <Field label="Landmark (optional)" className="sm:col-span-2">
          <Input value={form.landmark ?? ''} onChange={set('landmark')} />
        </Field>
        <Field label="City">
          <Input value={form.city} onChange={set('city')} />
        </Field>
        <Field label="Pincode">
          <Input inputMode="numeric" maxLength={6} value={form.pincode} onChange={set('pincode')} />
        </Field>
        <div className="sm:col-span-2">
          <Toggle checked={form.isDefault} onChange={(v) => setForm((f) => ({ ...f, isDefault: v }))} label="Make this my default address" />
        </div>
      </div>
    </Modal>
  );
}

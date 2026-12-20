import { useEffect, useMemo, useRef, useState } from 'react';
import { LocateFixed, Loader2 } from 'lucide-react';
import { mapPickerHtml, parseMapMessage, type LocateResult } from '@sabjiilelo/shared';
import { api } from '../lib/api';
import { GeoError, getPosition } from '../lib/geo';
import { Button } from './ui';
import { toast } from './toast';

// Jabalpur, used only when we have nothing better to start from.
const FALLBACK = { lat: 23.1815, lng: 79.9864 };

/**
 * Pick the exact delivery spot: move the OpenStreetMap under the fixed pin, then confirm.
 * `requireServiceable` blocks confirming outside the delivery area (used when choosing where to shop).
 */
export function MapPickerPanel({
  initial,
  requireServiceable,
  confirmLabel = 'Confirm location',
  onConfirm,
  onCancel,
}: {
  initial?: { lat: number; lng: number } | null;
  requireServiceable?: boolean;
  confirmLabel?: string;
  onConfirm: (r: LocateResult) => void;
  onCancel?: () => void;
}) {
  const [start, setStart] = useState<{ lat: number; lng: number } | null>(initial ?? null);
  const [mapKey, setMapKey] = useState(0);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [result, setResult] = useState<LocateResult | null>(null);
  const [looking, setLooking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const seq = useRef(0);
  const frame = useRef<HTMLIFrameElement>(null);

  // Starting point: given position, else the browser's GPS, else a default city centre.
  useEffect(() => {
    if (start) return;
    getPosition()
      .then(setStart)
      .catch(() => setStart(FALLBACK));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The map page reports the pin position by postMessage.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const m = parseMapMessage(e.data);
      if (m?.type === 'move' && typeof m.lat === 'number' && typeof m.lng === 'number') setPin({ lat: m.lat, lng: m.lng });
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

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

  const html = useMemo(() => (start ? mapPickerHtml({ lat: start.lat, lng: start.lng }) : ''), [start, mapKey]); // eslint-disable-line react-hooks/exhaustive-deps

  async function recentre() {
    setLocating(true);
    try {
      setStart(await getPosition());
      setMapKey((k) => k + 1);
    } catch (e) {
      toast.error(e instanceof GeoError ? e.message : 'Could not get your location');
    } finally {
      setLocating(false);
    }
  }

  const unserviceable = !!result && !result.serviceable;
  const canConfirm = !!result && !!pin && !looking && (!requireServiceable || result.serviceable);

  return (
    <div className="w-full space-y-3 text-left">
      <div className="relative h-72 overflow-hidden rounded-2xl border border-line bg-cream sm:h-80">
        {start ? (
          // allow-same-origin so tile requests carry a Referer: OpenStreetMap blocks requests without one (403).
          // The page is our own, and its only outside script (Leaflet) is pinned by an integrity hash.
          <iframe key={mapKey} ref={frame} title="Pick your delivery location" srcDoc={html} sandbox="allow-scripts allow-same-origin" referrerPolicy="strict-origin-when-cross-origin" className="h-full w-full border-0" />
        ) : (
          <div className="flex h-full items-center justify-center gap-2 text-sm text-muted">
            <Loader2 size={16} className="animate-spin" /> Finding your location…
          </div>
        )}
      </div>
      <p className="text-xs font-medium text-muted">Move the map so the pin sits on your door.</p>
      <div className="min-h-[48px] text-sm">
        {looking || !pin ? (
          <span className="text-muted">Finding address…</span>
        ) : error ? (
          <span className="text-danger">{error}</span>
        ) : result ? (
          <>
            <div className="font-semibold text-ink">{result.line1 ?? result.displayName ?? 'Selected location'}</div>
            <div className="text-muted">{[result.city, result.pincode].filter(Boolean).join(' – ')}</div>
            {unserviceable && <div className="mt-1 text-danger">{requireServiceable ? "We're not delivering here yet. Move the pin to a covered area." : "We don't deliver here yet, but you can still save it."}</div>}
          </>
        ) : null}
      </div>
      <div className="flex gap-2">
        <Button variant="outline" icon={<LocateFixed size={18} />} loading={locating} onClick={recentre} aria-label="Use my current location" />
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Back
          </Button>
        )}
        <Button className="flex-1" disabled={!canConfirm} onClick={() => result && pin && onConfirm({ ...result, lat: pin.lat, lng: pin.lng })}>
          {confirmLabel}
        </Button>
      </div>
    </div>
  );
}

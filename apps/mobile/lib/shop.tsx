import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { storage } from './storage';
import * as Haptics from 'expo-haptics';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { qk } from '@sabjiilelo/api-client';
import type { AreaRef, Cart } from '@sabjiilelo/shared';
import { api } from './api';
import { useAuth } from './auth';
import { toast } from '../components/toast';

const KEY = 'sl_location';

export interface Coords {
  lat: number;
  lng: number;
}

interface ShopState {
  ready: boolean;
  area: AreaRef | null;
  pincode: string | null;
  /** Exact pin the shopper dropped on the map, when they used it. */
  coords: Coords | null;
  setLocation: (area: AreaRef, pincode: string, coords?: Coords | null) => void;
  clearLocation: () => void;
}

const Ctx = createContext<ShopState | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [area, setArea] = useState<AreaRef | null>(null);
  const [pincode, setPincode] = useState<string | null>(null);
  const [coords, setCoords] = useState<Coords | null>(null);

  useEffect(() => {
    storage.get(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = JSON.parse(raw) as { area: AreaRef; pincode: string; coords?: Coords | null };
        setArea(saved.area);
        setPincode(saved.pincode);
        setCoords(saved.coords ?? null);
        // The saved area can be stale (database moved, area re-created): follow the pincode to the current one.
        api.catalog
          .serviceability(saved.pincode)
          .then((r) => {
            if (!r.serviceable || !r.area) {
              setArea(null);
              setPincode(null);
              setCoords(null);
              storage.remove(KEY).catch(() => undefined);
            } else if (r.area.id !== saved.area?.id) {
              setArea(r.area);
              storage.set(KEY, JSON.stringify({ area: r.area, pincode: saved.pincode, coords: saved.coords ?? null })).catch(() => undefined);
            }
          })
          .catch(() => undefined);
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  const setLocation = useCallback((a: AreaRef, pin: string, c: Coords | null = null) => {
    setArea(a);
    setPincode(pin);
    setCoords(c);
    storage.set(KEY, JSON.stringify({ area: a, pincode: pin, coords: c })).catch(() => undefined);
  }, []);

  const clearLocation = useCallback(() => {
    setArea(null);
    setPincode(null);
    setCoords(null);
    storage.remove(KEY).catch(() => undefined);
  }, []);

  // When the user signs out, forget the delivery area so the next visitor on this device
  // never sees the previous user's location/address.
  const { user } = useAuth();
  const wasSignedIn = useRef(false);
  useEffect(() => {
    if (user) wasSignedIn.current = true;
    else if (wasSignedIn.current) {
      wasSignedIn.current = false;
      clearLocation();
    }
  }, [user, clearLocation]);

  const value = useMemo(() => ({ ready, area, pincode, coords, setLocation, clearLocation }), [ready, area, pincode, coords, setLocation, clearLocation]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useShop() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useShop outside ShopProvider');
  return v;
}

export function useCart() {
  const { area } = useShop();
  const { user } = useAuth();
  const qc = useQueryClient();
  const key = qk.cart(area?.id ?? '');
  const query = useQuery({ queryKey: key, queryFn: () => api.me.cart(area!.id), enabled: !!area && user?.role === 'CUSTOMER' });

  const mutation = useMutation({
    mutationFn: ({ variantId, qty }: { variantId: string; qty: number }) => api.me.setCart(variantId, qty),
    onMutate: async ({ variantId, qty }) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<Cart>(key);
      if (prev) {
        const lines = prev.lines.map((l) => (l.variantId === variantId ? { ...l, qty } : l)).filter((l) => l.qty > 0);
        qc.setQueryData<Cart>(key, { lines, itemCount: lines.reduce((s, l) => s + l.qty, 0), subtotalPaise: lines.reduce((s, l) => s + l.qty * l.pricePaise, 0) });
      }
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
      toast((e as Error).message);
    },
    onSuccess: (cart) => qc.setQueryData(key, cart),
    // Any cached checkout total is now out of date.
    onSettled: () => qc.invalidateQueries({ queryKey: ['me', 'quote'] }),
  });

  return {
    cart: query.data ?? { lines: [], itemCount: 0, subtotalPaise: 0 },
    isLoading: query.isLoading,
    refetch: query.refetch,
    qtyOf: (variantId: string) => query.data?.lines.find((l) => l.variantId === variantId)?.qty ?? 0,
    setQty: (variantId: string, qty: number) => mutation.mutate({ variantId, qty }),
  };
}

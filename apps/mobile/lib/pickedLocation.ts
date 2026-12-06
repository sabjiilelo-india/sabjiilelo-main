import type { LocateResult } from '@sabjiilelo/shared';

/** Hands the pin chosen on the map screen back to the address form that opened it. */
let picked: LocateResult | null = null;

export const setPickedLocation = (r: LocateResult | null) => {
  picked = r;
};

/** Returns the pending pin once, then forgets it. */
export function takePickedLocation(): LocateResult | null {
  const r = picked;
  picked = null;
  return r;
}

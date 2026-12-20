import { afterEach, describe, expect, it, vi } from 'vitest';
import { reverseGeocode } from '../src/services/geocode';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe('reverse geocoding', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('falls back to the second provider when the first refuses the request', async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url.includes('nominatim') ? json({}, 429) : json({ features: [{ properties: { postcode: '482001', county: 'Jabalpur', street: 'Civil Lines' } }] }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const r = await reverseGeocode(23.11, 79.91);
    expect(r).toMatchObject({ pincode: '482001', city: 'Jabalpur', line1: 'Civil Lines' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('fails when both providers fail', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json({}, 503)));
    await expect(reverseGeocode(23.22, 79.92)).rejects.toThrow();
  });
});

/**
 * Cashfree gateway unit tests. No database and no network: Cashfree's HTTP API is replaced by a stub,
 * so these check exactly what we send and how we read the answers.
 */
import crypto from 'node:crypto';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

type Gateway = typeof import('../src/services/payments').gateway;
let gateway: Gateway;
const SECRET = 'test_secret_key';

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL ||= 'postgresql://x:y@localhost:5432/none';
  process.env.JWT_SECRET ||= 'jwt-secret-for-tests';
  process.env.REFRESH_SECRET ||= 'refresh-secret-for-tests';
  process.env.PUBLIC_URL = 'https://api.example.test';
  process.env.CASHFREE_APP_ID = 'TEST_APP_ID';
  process.env.CASHFREE_SECRET_KEY = SECRET;
  process.env.CASHFREE_ENV = 'sandbox';
  gateway = (await import('../src/services/payments')).gateway;
});

afterEach(() => vi.unstubAllGlobals());

function stubFetch(status: number, json: unknown) {
  const fn = vi.fn(async () => new Response(JSON.stringify(json), { status, headers: { 'content-type': 'application/json' } }));
  vi.stubGlobal('fetch', fn);
  return fn;
}

describe('cashfree gateway', () => {
  it('is live (not mock) when credentials are set', () => {
    expect(gateway.isMock).toBe(false);
    expect(gateway.mode).toBe('sandbox');
  });

  it('creates an order with the right URL, headers and body, and returns the session', async () => {
    const fetchFn = stubFetch(200, { order_id: 'ord_1', payment_session_id: 'session_abc' });
    const out = await gateway.createOrder({ gatewayOrderId: 'ord_1', amountPaise: 12550, customerId: 'user_1', customerPhone: '9876543210', customerName: 'Asha' });
    expect(out).toEqual({ gatewayOrderId: 'ord_1', paymentSessionId: 'session_abc' });

    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://sandbox.cashfree.com/pg/orders');
    const headers = init.headers as Record<string, string>;
    expect(headers['x-client-id']).toBe('TEST_APP_ID');
    expect(headers['x-client-secret']).toBe(SECRET);
    expect(headers['x-api-version']).toBe('2023-08-01');
    const sent = JSON.parse(String(init.body));
    expect(sent.order_amount).toBe(125.5); // rupees, not paise
    expect(sent.order_currency).toBe('INR');
    expect(sent.customer_details.customer_phone).toBe('9876543210');
    expect(sent.order_meta.notify_url).toBe('https://api.example.test/api/payments/webhook');
    expect(new Date(sent.order_expiry_time).getTime()).toBeGreaterThan(Date.now() + 15 * 60_000);
  });

  it('turns a Cashfree error into a clear 502', async () => {
    stubFetch(400, { message: 'order_amount is invalid' });
    await expect(gateway.createOrder({ gatewayOrderId: 'o', amountPaise: 1, customerId: 'u', customerPhone: '9876543210' })).rejects.toMatchObject({ status: 502 });
  });

  it('reads payment status from Cashfree, never from the client', async () => {
    stubFetch(200, [
      { cf_payment_id: 111, payment_status: 'FAILED', payment_amount: 100 },
      { cf_payment_id: 222, payment_status: 'SUCCESS', payment_amount: 249.5 },
      { cf_payment_id: 333, payment_status: 'PENDING', payment_amount: 100 },
    ]);
    const rows = await gateway.paymentsFor('ord_1');
    expect(rows.map((r) => r.status)).toEqual(['FAILED', 'SUCCESS', 'PENDING']);
    const ok = rows.find((r) => r.status === 'SUCCESS')!;
    expect(ok).toEqual({ paymentId: '222', amountPaise: 24950, status: 'SUCCESS' });
  });

  it('refunds with our own refund id (so a retry cannot pay twice), amount in rupees', async () => {
    const fetchFn = stubFetch(200, { refund_id: 'refund_row_1', refund_status: 'PENDING' });
    const r = await gateway.refund('ord_1', 2000, 'refund_row_1', 'Refund for SL-1');
    expect(r.id).toBe('refund_row_1');
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://sandbox.cashfree.com/pg/orders/ord_1/refunds');
    const sent = JSON.parse(String(init.body));
    expect(sent).toMatchObject({ refund_amount: 20, refund_id: 'refund_row_1' });
  });

  it('treats a repeated refund id as already done', async () => {
    stubFetch(409, { message: 'refund_id already exists' });
    expect(await gateway.refund('ord_1', 2000, 'refund_row_1', 'x')).toEqual({ id: 'refund_row_1' });
  });

  it('does not call Cashfree for refunds on old mock orders', async () => {
    const fetchFn = stubFetch(200, {});
    const r = await gateway.refund('order_mock_abc', 500, 'r1', 'x');
    expect(r.id).toMatch(/^rfnd_mock_/);
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe('cashfree webhook signature', () => {
  const body = Buffer.from(JSON.stringify({ type: 'PAYMENT_SUCCESS_WEBHOOK', data: { order: { order_id: 'ord_1' } } }));
  const sign = (ts: string, raw = body) => crypto.createHmac('sha256', SECRET).update(ts + raw.toString('utf8')).digest('base64');

  it('accepts a correctly signed, recent webhook', () => {
    const ts = String(Date.now());
    expect(gateway.verifyWebhook(body, sign(ts), ts)).toBe(true);
  });
  it('rejects a wrong signature or a tampered body', () => {
    const ts = String(Date.now());
    expect(gateway.verifyWebhook(body, 'not-the-signature', ts)).toBe(false);
    expect(gateway.verifyWebhook(Buffer.from('{"tampered":true}'), sign(ts), ts)).toBe(false);
  });
  it('rejects missing headers', () => {
    expect(gateway.verifyWebhook(body, undefined, String(Date.now()))).toBe(false);
    expect(gateway.verifyWebhook(body, 'x', undefined)).toBe(false);
  });
  it('rejects a replayed old webhook', () => {
    const old = String(Date.now() - 60 * 60_000);
    expect(gateway.verifyWebhook(body, sign(old), old)).toBe(false);
  });
});

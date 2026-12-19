import crypto from 'node:crypto';
import { env } from '../config/env';
import { logger } from '../lib/logger';
import { AppError } from '../lib/errors';

/**
 * Cashfree Payment Gateway (API version 2023-08-01).
 *
 * Flow: we create a Cashfree order and hand its `payment_session_id` to the app or website, which opens
 * Cashfree Checkout. Afterwards we never trust the browser: the server asks Cashfree for the real payment
 * status (and Cashfree also calls our webhook). Without credentials a mock gateway runs so checkout,
 * verification and refunds can be exercised end to end in development.
 *
 * The database columns are still called razorpay* from the first version. They simply hold Cashfree's
 * order id, payment id and refund id, so no migration is needed.
 */
const BASE = env.CASHFREE_ENV === 'production' ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg';
const API_VERSION = '2023-08-01';
const ORDER_EXPIRY_MIN = 16; // a minute longer than the 15-minute unpaid-order auto-cancel
const live = env.cashfreeEnabled;

const MOCK_SECRET = 'mock-secret';
const isMockId = (id: string) => /^(order_mock_|order_demo_|pay_mock_|pay_demo_)/.test(id);

export interface GatewayOrderInput {
  /** Our unique reference for this payment attempt (letters, digits, _ and -; max 45). */
  gatewayOrderId: string;
  amountPaise: number;
  customerId: string;
  customerPhone: string;
  customerName?: string | null;
  customerEmail?: string | null;
}

export interface GatewayPayment {
  paymentId: string;
  amountPaise: number;
  status: 'SUCCESS' | 'PENDING' | 'FAILED' | 'OTHER';
}

async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'x-client-id': env.CASHFREE_APP_ID,
      'x-client-secret': env.CASHFREE_SECRET_KEY,
      'x-api-version': API_VERSION,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* non-JSON error page */
  }
  if (!res.ok) {
    const msg = (json as { message?: string } | null)?.message ?? `Cashfree returned ${res.status}`;
    logger.error({ status: res.status, path, response: json }, 'cashfree request failed');
    throw new AppError(502, 'PAYMENT_GATEWAY', `Payment service error: ${msg}`);
  }
  return json as T;
}

const rupees = (paise: number) => Math.round(paise) / 100;
const toPaise = (rupee: number) => Math.round(Number(rupee) * 100);

export const gateway = {
  isMock: !live,
  /** 'sandbox' | 'production' for Cashfree's checkout script; 'mock' without credentials. */
  mode: live ? env.CASHFREE_ENV : ('mock' as const),

  /** Creates the order at Cashfree and returns the session the checkout needs. */
  async createOrder(input: GatewayOrderInput): Promise<{ gatewayOrderId: string; paymentSessionId: string }> {
    if (!live) return { gatewayOrderId: `order_mock_${crypto.randomBytes(8).toString('hex')}`, paymentSessionId: 'session_mock' };
    const created = await call<{ order_id: string; payment_session_id: string }>('POST', '/orders', {
      order_id: input.gatewayOrderId,
      order_amount: rupees(input.amountPaise),
      order_currency: 'INR',
      customer_details: {
        customer_id: input.customerId.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 50) || 'customer',
        customer_phone: input.customerPhone,
        ...(input.customerName ? { customer_name: input.customerName.slice(0, 100) } : {}),
        ...(input.customerEmail ? { customer_email: input.customerEmail } : {}),
      },
      order_meta: {
        return_url: `${env.PUBLIC_URL}/api/payments/return?order_id={order_id}`,
        notify_url: `${env.PUBLIC_URL}/api/payments/webhook`,
      },
      order_expiry_time: new Date(Date.now() + ORDER_EXPIRY_MIN * 60_000).toISOString(),
    });
    return { gatewayOrderId: created.order_id, paymentSessionId: created.payment_session_id };
  },

  /** What Cashfree itself says about the payments made on this order. Never trusts the client. */
  async paymentsFor(gatewayOrderId: string): Promise<GatewayPayment[]> {
    if (!live) return [];
    const rows = await call<{ cf_payment_id: string | number; payment_status: string; payment_amount: number }[]>('GET', `/orders/${encodeURIComponent(gatewayOrderId)}/payments`);
    return (Array.isArray(rows) ? rows : []).map((r) => ({
      paymentId: String(r.cf_payment_id),
      amountPaise: toPaise(r.payment_amount),
      status: r.payment_status === 'SUCCESS' ? 'SUCCESS' : r.payment_status === 'PENDING' || r.payment_status === 'NOT_ATTEMPTED' ? 'PENDING' : r.payment_status === 'FAILED' || r.payment_status === 'USER_DROPPED' || r.payment_status === 'CANCELLED' ? 'FAILED' : 'OTHER',
    }));
  },

  /**
   * Cashfree signs a webhook with base64(HMAC-SHA256(timestamp + rawBody)) using your secret key.
   * Requests older than 10 minutes are refused, so a captured webhook cannot be replayed later.
   */
  verifyWebhook(rawBody: Buffer, signature: string | undefined, timestamp: string | undefined, now = Date.now()): boolean {
    if (!live || !signature || !timestamp) return false;
    const ts = Number(timestamp);
    if (Number.isFinite(ts) && Math.abs(now - (ts < 1e12 ? ts * 1000 : ts)) > 10 * 60_000) return false;
    const expected = crypto.createHmac('sha256', env.CASHFREE_SECRET_KEY).update(timestamp + rawBody.toString('utf8')).digest('base64');
    return safeEqual(expected, signature);
  },

  /** Mock mode only: lets the development checkout produce a payment the verify call accepts. */
  mockSign(gatewayOrderId: string, paymentId: string): string {
    if (live) throw new Error('mockSign is only available without Cashfree credentials');
    return crypto.createHmac('sha256', MOCK_SECRET).update(`${gatewayOrderId}|${paymentId}`).digest('hex');
  },
  verifyMock(gatewayOrderId: string, paymentId: string, signature: string): boolean {
    if (live) return false;
    return safeEqual(crypto.createHmac('sha256', MOCK_SECRET).update(`${gatewayOrderId}|${paymentId}`).digest('hex'), signature);
  },

  /**
   * Refunds part or all of an order. `refundId` is our own refund row id, so retrying the same refund
   * can never pay the customer twice: Cashfree rejects a repeated refund_id.
   */
  async refund(gatewayOrderId: string, amountPaise: number, refundId: string, note: string): Promise<{ id: string }> {
    if (!live || isMockId(gatewayOrderId)) return { id: `rfnd_mock_${crypto.randomBytes(6).toString('hex')}` };
    const id = refundId.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
    try {
      const r = await call<{ refund_id: string }>('POST', `/orders/${encodeURIComponent(gatewayOrderId)}/refunds`, {
        refund_amount: rupees(amountPaise),
        refund_id: id,
        refund_note: note.slice(0, 100),
      });
      logger.info({ refundId: r.refund_id, amountPaise }, 'cashfree refund created');
      return { id: r.refund_id ?? id };
    } catch (e) {
      // A repeated refund_id means this exact refund already went through earlier.
      if (e instanceof AppError && /already|duplicate|exist/i.test(e.message)) return { id };
      throw e;
    }
  },
};

function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

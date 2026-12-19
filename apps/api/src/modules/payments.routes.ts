import crypto from 'node:crypto';
import express, { Router } from 'express';
import { verifyPaymentSchema } from '@sabjiilelo/shared';
import { prisma } from '../lib/prisma';
import { body } from '../lib/http';
import { AppError, badRequest, forbidden, notFound } from '../lib/errors';
import { logger } from '../lib/logger';
import { authenticate, me, requireRole } from '../middleware/auth';
import { gateway } from '../services/payments';
import { loadOrder, markPaid, toOrderDetail } from '../services/orders';

export const paymentsRouter = Router();

/**
 * Called by the app or website after Cashfree Checkout closes. The client's word is never trusted:
 * the server asks Cashfree whether this order was really paid, and only then marks it paid.
 * If the payment is still pending (e.g. a UPI request), the order stays unpaid and the webhook finishes it later.
 */
paymentsRouter.post('/verify', authenticate, requireRole('CUSTOMER'), async (req, res) => {
  const u = me(req);
  const input = body(req, verifyPaymentSchema);
  const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: input.gatewayOrderId }, include: { order: true } });
  if (!payment || payment.orderId !== input.orderId) throw notFound('Payment');
  if (payment.order.customerId !== u.sub) throw forbidden();

  if (gateway.isMock) {
    if (!input.paymentId || !input.signature || !gateway.verifyMock(input.gatewayOrderId, input.paymentId, input.signature)) {
      return res.json(toOrderDetail(await loadOrder(payment.orderId), { id: u.sub, role: u.role }));
    }
    const order = await markPaid(input.gatewayOrderId, input.paymentId, { via: 'mock-verify' });
    return res.json(toOrderDetail(order, { id: u.sub, role: u.role }));
  }

  const paid = (await gateway.paymentsFor(input.gatewayOrderId)).find((p) => p.status === 'SUCCESS');
  const order = paid ? await markPaid(input.gatewayOrderId, paid.paymentId, { via: 'client-verify', paid }, paid.amountPaise) : await loadOrder(payment.orderId);
  res.json(toOrderDetail(order, { id: u.sub, role: u.role }));
});

/** Development checkout: returns what a successful payment would hand back. Disabled once Cashfree is configured. */
paymentsRouter.post('/mock-checkout', authenticate, requireRole('CUSTOMER'), async (req, res) => {
  if (!gateway.isMock) throw forbidden('Mock checkout is disabled when Cashfree credentials are configured');
  const gatewayOrderId = String(req.body?.gatewayOrderId ?? '');
  const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: gatewayOrderId }, include: { order: true } });
  if (!payment || payment.order.customerId !== me(req).sub) throw notFound('Payment');
  const paymentId = `pay_mock_${crypto.randomBytes(8).toString('hex')}`;
  res.json({ gatewayOrderId, paymentId, signature: gateway.mockSign(gatewayOrderId, paymentId) });
});

/**
 * The page the mobile app opens in a WebView to run Cashfree Checkout. It is served from our own domain,
 * so Cashfree sees an approved website, and it sets its own security policy because the default one would
 * block Cashfree's script. The session id only lets the holder open that one payment.
 */
paymentsRouter.get('/pay', (req, res) => {
  const session = String(req.query.session ?? '');
  const mode = req.query.mode === 'production' ? 'production' : 'sandbox';
  if (!/^[A-Za-z0-9_\-.=]{8,400}$/.test(session)) throw badRequest('Invalid payment session');
  res.removeHeader('Content-Security-Policy');
  res.setHeader('Cache-Control', 'no-store');
  res.type('html').send(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pay</title></head>` +
      `<body style="font-family:system-ui;background:#fbf6ea;color:#1f2a24;text-align:center;padding:48px 24px"><p id="m">Opening secure payment…</p>` +
      `<script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script><script>` +
      `try{var cf=Cashfree({mode:${JSON.stringify(mode)}});cf.checkout({paymentSessionId:${JSON.stringify(session)},redirectTarget:"_self"});}` +
      `catch(e){document.getElementById("m").textContent="Could not open the payment page. Please go back and try again.";}` +
      `</script></body></html>`,
  );
});

/**
 * Cashfree sends the customer back here after paying (used by the WebView and mobile browsers).
 * It is only a "you can close this" page: the app then calls /verify, which is what actually confirms payment.
 */
paymentsRouter.get('/return', (_req, res) => {
  res.type('html').send(
    '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Payment</title>' +
      '<body style="font-family:system-ui;background:#fbf6ea;color:#1f2a24;text-align:center;padding:48px 24px">' +
      '<h2>Thank you</h2><p>We are confirming your payment. You can go back to the Sabjii Le Lo app.</p></body>',
  );
});

/** Cashfree server-to-server webhook. Mounted before the JSON parser so the raw body can be verified. */
export const cashfreeWebhook = [
  express.raw({ type: '*/*' }),
  async (req: express.Request, res: express.Response) => {
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
    if (!gateway.verifyWebhook(raw, req.header('x-webhook-signature'), req.header('x-webhook-timestamp'))) return res.status(400).json({ ok: false });
    try {
      const event = JSON.parse(raw.toString('utf8')) as {
        type?: string;
        data?: { order?: { order_id?: string }; payment?: { cf_payment_id?: string | number; payment_status?: string; payment_amount?: number } };
      };
      const p = event.data?.payment;
      const orderId = event.data?.order?.order_id;
      // Cashfree's docs show the event name both as PAYMENT_SUCCESS and PAYMENT_SUCCESS_WEBHOOK; accept either.
      if ((event.type === 'PAYMENT_SUCCESS' || event.type === 'PAYMENT_SUCCESS_WEBHOOK') && p?.payment_status === 'SUCCESS' && orderId && p.cf_payment_id != null) {
        await markPaid(orderId, String(p.cf_payment_id), event, p.payment_amount != null ? Math.round(Number(p.payment_amount) * 100) : undefined);
      }
    } catch (err) {
      logger.error({ err }, 'webhook handling failed');
      // A temporary failure (database down) must be retried by Cashfree; a permanent one (unknown order, wrong amount) must not.
      if (!(err instanceof AppError) || err.status >= 500) return res.status(500).json({ ok: false });
    }
    res.json({ ok: true });
  },
] as const;

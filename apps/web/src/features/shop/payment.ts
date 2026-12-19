import type { OrderDetail, PaymentCheckout } from '@sabjiilelo/shared';
import { api } from '../../lib/api';

interface CashfreeResult {
  error?: { message?: string };
  paymentDetails?: unknown;
  redirect?: boolean;
}
declare global {
  interface Window {
    Cashfree?: (opts: { mode: 'sandbox' | 'production' }) => { checkout: (o: { paymentSessionId: string; redirectTarget?: string }) => Promise<CashfreeResult | undefined> };
  }
}

function loadScript(): Promise<void> {
  if (window.Cashfree) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Could not load the payment page. Check your connection.'));
    document.body.appendChild(s);
  });
}

/**
 * Opens Cashfree Checkout and then asks the server whether the order was really paid.
 * Returns the paid order, or null if the customer closed the popup or the payment is still pending.
 * In mock mode (no Cashfree credentials on the server) `confirmMock` decides the outcome instead.
 */
export async function payOnline(orderId: string, c: PaymentCheckout, confirmMock: () => Promise<boolean>): Promise<OrderDetail | null> {
  if (c.mock) {
    if (!(await confirmMock())) return null;
    const signed = await api.payments.mockCheckout(c.gatewayOrderId);
    return api.payments.verify({ orderId, ...signed });
  }
  await loadScript();
  const cashfree = window.Cashfree!({ mode: c.mode === 'production' ? 'production' : 'sandbox' });
  await cashfree.checkout({ paymentSessionId: c.paymentSessionId, redirectTarget: '_modal' });
  // Whatever the popup reports, the server checks with Cashfree before the order counts as paid.
  const order = await api.payments.verify({ orderId, gatewayOrderId: c.gatewayOrderId });
  return order.status === 'PAYMENT_PENDING' ? null : order;
}

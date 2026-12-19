import { router } from 'expo-router';
import { confirm } from '../components/confirm';
import type { OrderDetail, PaymentCheckout } from '@sabjiilelo/shared';
import { api } from './api';

/**
 * Starts payment for an order. In mock mode (no Cashfree credentials on the server) the user confirms a
 * simulated payment; otherwise Cashfree Checkout opens in a WebView screen, which verifies with the server.
 */
export async function startPayment(orderId: string, c: PaymentCheckout): Promise<OrderDetail | null> {
  if (!c.mock) {
    router.push({ pathname: '/pay', params: { orderId, checkout: JSON.stringify(c) } });
    return null;
  }
  const ok = await confirm({
    title: `Pay ₹${(c.amountPaise / 100).toFixed(2)}`,
    message: 'Test mode: Cashfree is not configured on the server yet, so this simulates a successful UPI payment.',
    confirmText: 'Pay now',
    icon: 'card',
  });
  if (!ok) return null;
  const signed = await api.payments.mockCheckout(c.gatewayOrderId);
  return api.payments.verify({ orderId, ...signed });
}

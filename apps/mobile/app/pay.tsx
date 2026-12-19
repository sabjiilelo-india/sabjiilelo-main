import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { WebView } from 'react-native-webview';
import { useQueryClient } from '@tanstack/react-query';
import { qk } from '@sabjiilelo/api-client';
import type { PaymentCheckout } from '@sabjiilelo/shared';
import { api, API_URL } from '../lib/api';
import { Button, Loader, T } from '../components/ui';
import { ToastHost, toast } from '../components/toast';

/**
 * Cashfree Checkout inside a WebView (the page is served by our own API, so it works in Expo Go and release builds).
 * Whatever the page reports, the server asks Cashfree whether the order was really paid.
 */
export default function Pay() {
  const { orderId, checkout } = useLocalSearchParams<{ orderId: string; checkout: string }>();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const finished = useRef(false);

  let c: PaymentCheckout | null = null;
  try {
    c = checkout ? (JSON.parse(checkout) as PaymentCheckout) : null;
  } catch {
    c = null;
  }

  /** Asks the server for the real payment status. Returns true when the order is paid. */
  async function check(quiet: boolean): Promise<boolean> {
    if (!c || !orderId || finished.current) return false;
    try {
      const order = await api.payments.verify({ orderId, gatewayOrderId: c.gatewayOrderId });
      qc.invalidateQueries({ queryKey: qk.myOrder(orderId) });
      if (order.status !== 'PAYMENT_PENDING') {
        finished.current = true;
        toast('Payment successful');
        router.back();
        return true;
      }
      if (!quiet) toast('Payment not confirmed yet. If money was deducted, your order confirms automatically within a few minutes.');
    } catch (e) {
      if (!quiet) toast((e as Error).message);
    }
    return false;
  }

  // Coming back from a UPI app: check straight away.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void check(true);
    });
    return () => sub.remove();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // A missing or damaged checkout parameter must not crash the screen.
  if (!c || !orderId) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 }}>
        <T style={{ textAlign: 'center' }}>We could not start the payment. Please open your order and try again.</T>
        <Button title="Go back" onPress={() => router.back()} />
      </View>
    );
  }

  const uri = `${API_URL}/payments/pay?session=${encodeURIComponent(c.paymentSessionId)}&mode=${c.mode === 'production' ? 'production' : 'sandbox'}`;

  return (
    <View style={{ flex: 1 }}>
      <WebView
        source={{ uri }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        startInLoadingState
        renderLoading={() => <Loader />}
        setSupportMultipleWindows={false}
        onShouldStartLoadWithRequest={(req) => {
          // Cashfree returns the customer to our /payments/return page when the payment is done.
          if (req.url.includes('/payments/return')) {
            setBusy(true);
            void check(false).finally(() => setBusy(false));
            return false;
          }
          // UPI apps (GPay, PhonePe, Paytm...) open through custom links such as upi:// that a WebView cannot show.
          if (!/^https?:/i.test(req.url) && req.url !== 'about:blank') {
            Linking.openURL(req.url).catch(() => toast('No UPI app found on this phone. Please choose another payment option.'));
            return false;
          }
          return true;
        }}
      />
      <View style={{ padding: 12, gap: 8, borderTopWidth: 1, borderTopColor: '#eadfc7', backgroundColor: '#fff' }}>
        <Button title="I have paid, check status" size="sm" loading={busy} onPress={() => { setBusy(true); void check(false).finally(() => setBusy(false)); }} />
        <Button title="Cancel payment" size="sm" variant="ghost" onPress={() => router.back()} />
      </View>
      <ToastHost />
    </View>
  );
}

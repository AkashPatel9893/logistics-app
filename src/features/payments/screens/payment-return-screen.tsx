import { useEffect } from 'react';

import { AppSpinner } from '@/components/feedback';
import { FocusAwareStatusBar } from '@/components/layout';
import { AppText, AppView } from '@/components/ui';
import { goBack, useLocalSearchParams, useRouter } from '@/services/navigation';

/**
 * Fallback route for `ryno://payments/return` when an external browser hands back to the app
 * instead of `openAuthSession` closing automatically.
 */
export function PaymentReturnScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    paymentId?: string;
    payment_id?: string;
    orderId?: string;
    order_id?: string;
    for?: string;
  }>();
  const paymentId = params.paymentId ?? params.payment_id ?? '';
  const orderId = params.orderId ?? params.order_id ?? '';
  const targetFor = params.for ?? (orderId ? 'order' : 'topup');

  useEffect(() => {
    if (paymentId) {
      router.replace({
        pathname: '/payment-status',
        params: { paymentId, mode: 'verify', for: targetFor, orderId },
      });
      return;
    }
    if (router.canGoBack()) {
      goBack(router);
    } else {
      router.replace('/(tabs)/orders');
    }
  }, [orderId, paymentId, router, targetFor]);

  return (
    <AppView center className="flex-1 bg-background px-6">
      <FocusAwareStatusBar />
      <AppSpinner size="large" />
      <AppText className="mt-4 text-label-md font-medium text-muted">Returning to Ryno…</AppText>
    </AppView>
  );
}

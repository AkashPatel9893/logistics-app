import { useEffect } from 'react';

import { AppSpinner } from '@/components/feedback';
import { FocusAwareStatusBar } from '@/components/layout';
import { AppText, AppView } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { goBack, useLocalSearchParams, useRouter } from '@/services/navigation';

import { loadPendingTopup } from '../pending-topup';

/**
 * Fallback route for `ryno://payments/return` when an external browser hands back to the app
 * instead of `openAuthSession` closing automatically.
 */
export function PaymentReturnScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    paymentId?: string;
    payment_id?: string;
    orderId?: string;
    order_id?: string;
    for?: string;
    returnTo?: string;
    return_to?: string;
  }>();
  const paymentId = params.paymentId ?? params.payment_id ?? '';
  const orderId = params.orderId ?? params.order_id ?? '';
  const returnTo = params.returnTo ?? params.return_to ?? '';
  // Leave `for` empty when the deep link only carried `payment_id` so PaymentStatusScreen derives
  // the real target (`order` vs `topup`) and `orderId` from `GET /payments/{id}` instead of forcing topup.
  const targetFor = params.for ?? (orderId ? 'order' : '');

  useEffect(() => {
    if (paymentId) {
      const pending = !orderId && targetFor !== 'order' ? loadPendingTopup() : null;
      const matchingTopup = pending?.paymentId === paymentId ? pending : null;
      const topupReturnTo = returnTo || matchingTopup?.returnTo;
      router.replace({
        pathname: '/payment-status',
        params: {
          paymentId,
          mode: 'verify',
          for: matchingTopup ? 'topup' : targetFor,
          orderId,
          ...(matchingTopup ? { amount: String(matchingTopup.amount) } : {}),
          ...(topupReturnTo ? { returnTo: topupReturnTo } : {}),
        },
      });
      return;
    }
    if (router.canGoBack()) {
      goBack(router);
    } else {
      router.replace('/(tabs)/orders');
    }
  }, [orderId, paymentId, returnTo, router, targetFor]);

  return (
    <AppView center className="flex-1 bg-background px-6">
      <FocusAwareStatusBar />
      <AppSpinner size="large" />
      <AppText className="mt-4 text-label-md font-medium text-muted">
        {t('payment.returningToRyno')}
      </AppText>
    </AppView>
  );
}

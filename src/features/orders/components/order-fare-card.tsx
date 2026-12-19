import { AppText, AppView, Card } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import type { Order } from '@/types/api-models';
import { formatFare } from '@/utils/format';

import { cancelReasonText } from '../cancel-reason';
import { getOrderPayableTotal } from '../order-amount';
import { formatPaymentHoldStatus, formatPaymentMethodLabel } from '../order-stage-labels';

function getPaymentLabel(order: Order): string {
  const method = formatPaymentMethodLabel(order);
  return [
    method,
    order.payment.timing === 'on-pickup'
      ? 'Pay at pickup'
      : order.payment.timing === 'on-delivery'
        ? 'Pay at drop'
        : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** The total for a trip not yet delivered (or a cancelled one's charge); delivered trips show a receipt. */
export function OrderFareCard({ order }: { order: Order }) {
  const { t } = useTranslation();
  const isCancelled = order.status === 'cancelled';
  const paymentLabel = getPaymentLabel(order);
  // Why it was cancelled ("No driver accepted in time"): the only place it shows since the trip
  // timeline was removed.
  // A failed delivery is not charged (backend wallet/order_entries.py: nothing is paid).
  const isFailed = order.status === 'delivery_failed';
  const failureReason = order.deliveryFailure?.reason?.trim();
  const cancelReason = isCancelled
    ? cancelReasonText(order.cancelReasonCode)
    : isFailed
      ? failureReason
        ? t('order.deliveryFailedWithReason', { reason: failureReason })
        : t('order.deliveryFailedNoCharge')
      : null;
  const split = order.paymentSplit;
  const showActiveSplit = Boolean(
    split &&
    !isCancelled &&
    !isFailed &&
    split.holdStatus.toUpperCase() !== 'RELEASED' &&
    split.walletPart > 0,
  );
  const showReleasedSplit = Boolean(split && split.holdStatus.toUpperCase() === 'RELEASED');
  const total = isCancelled
    ? (order.cancellationFee ?? 0)
    : isFailed
      ? 0
      : getOrderPayableTotal(order);
  const discount =
    !isCancelled && !isFailed && order.pricing.discount != null && order.pricing.discount > 0
      ? order.pricing.discount
      : null;
  const originalTotal = total != null && discount != null ? total + discount : null;

  return (
    <Card variant="elevated" className="rounded-3xl">
      {originalTotal != null && discount != null ? (
        <AppView className="mb-1.5 gap-1">
          <AppView row className="items-center justify-between gap-3">
            <AppText className="shrink-0 text-label-sm text-muted">Total fare</AppText>
            <AppText className="text-right text-label-sm tabular-nums text-muted line-through">
              {formatFare(originalTotal)}
            </AppText>
          </AppView>
          <AppView row className="items-center justify-between gap-3">
            <AppText className="shrink-0 text-label-sm text-muted">Discount</AppText>
            <AppText className="text-right text-label-sm font-medium tabular-nums text-success">
              -{formatFare(discount)}
            </AppText>
          </AppView>
        </AppView>
      ) : null}
      <AppView row className="items-center justify-between gap-3">
        <AppText
          accessibilityRole="header"
          className="flex-1 text-label-md font-bold text-foreground"
        >
          {isCancelled ? 'Cancellation charge' : 'Total'}
        </AppText>
        <AppText className="shrink-0 text-heading-xs font-bold tabular-nums text-foreground">
          {total != null ? formatFare(total) : 'N/A'}
        </AppText>
      </AppView>
      {cancelReason ? (
        <AppText className="mt-2 text-label-sm text-muted">{cancelReason}</AppText>
      ) : null}
      {showActiveSplit && split ? (
        <AppView className="mt-2.5 gap-1.5 border-t border-divider pt-2.5">
          <AppView row className="items-center justify-between gap-3">
            <AppText className="shrink-0 text-label-sm text-muted">
              {t('order.split.fromWallet')} ({formatPaymentHoldStatus(split.holdStatus)})
            </AppText>
            <AppText className="text-right text-label-sm font-semibold tabular-nums text-brand">
              {formatFare(split.walletPart)}
            </AppText>
          </AppView>
          <AppView row className="items-center justify-between gap-3">
            <AppText className="shrink-0 text-label-sm text-muted">
              {t('order.split.remainingPayable')}
            </AppText>
            <AppText className="text-right text-label-sm font-semibold tabular-nums text-foreground">
              {formatFare(split.cashPart)}
            </AppText>
          </AppView>
        </AppView>
      ) : showReleasedSplit ? (
        <AppText className="mt-2 text-label-xs text-muted">{t('order.split.releasedNote')}</AppText>
      ) : null}
      {paymentLabel && !isCancelled && !isFailed ? (
        <AppView row className="mt-2 items-start justify-between gap-3">
          <AppText className="shrink-0 text-label-sm text-muted">Payment</AppText>
          <AppText className="flex-1 text-right text-label-sm text-foreground">
            {paymentLabel}
          </AppText>
        </AppView>
      ) : null}
    </Card>
  );
}

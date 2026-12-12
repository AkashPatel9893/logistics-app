import { AppText, AppView, Card } from '@/components/ui';
import type { Order } from '@/types/api-models';
import { formatFare } from '@/utils/format';

import { getOrderPayableTotal } from '../order-amount';
import { formatPaymentMethodLabel } from '../order-stage-labels';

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
  const isCancelled = order.status === 'cancelled';
  const paymentLabel = getPaymentLabel(order);
  const total = isCancelled ? (order.cancellationFee ?? 0) : getOrderPayableTotal(order);
  const discount =
    !isCancelled && order.pricing.discount != null && order.pricing.discount > 0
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
      {paymentLabel && !isCancelled ? (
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

import { chosenMethodLabel } from '../order-stage-labels';
import { AppText, AppView, Card } from '@/components/ui';
import type { Order } from '@/types/api-models';
import { formatFare } from '@/utils/format';

function getPaymentLabel(order: Order): string {
  const method =
    order.payment.methodLabel !== '—'
      ? order.payment.methodLabel
      : chosenMethodLabel(order.payment.chosenMethod);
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
  const total = isCancelled
    ? (order.cancellationFee ?? 0)
    : order.pricing.payable != null
      ? order.pricing.payable + order.tipTotal
      : null;

  return (
    <Card variant="elevated" className="rounded-3xl">
      <AppView row className="items-center justify-between">
        <AppText accessibilityRole="header" className="text-[16px] font-bold text-foreground">
          {isCancelled ? 'Cancellation charge' : 'Total'}
        </AppText>
        <AppText className="text-[20px] font-bold tabular-nums text-foreground">
          {total != null ? formatFare(total) : 'N/A'}
        </AppText>
      </AppView>
      {paymentLabel && !isCancelled ? (
        <AppView row className="mt-2 justify-between">
          <AppText className="text-[14px] text-muted">Payment</AppText>
          <AppText className="text-[14px] text-foreground">{paymentLabel}</AppText>
        </AppView>
      ) : null}
    </Card>
  );
}

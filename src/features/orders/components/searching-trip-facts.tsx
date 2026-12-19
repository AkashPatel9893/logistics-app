import { PinGlyph } from '@/components/media';
import { AppText, AppView, StatusTag } from '@/components/ui';
import type { Order } from '@/types/api-models';
import { formatFare } from '@/utils/format';

import { getOrderPayableTotal } from '../order-amount';
import { formatPaymentMethodLabel, formatPaymentSplitLine } from '../order-stage-labels';

function Fact({ label }: { label: string }) {
  return (
    <AppView className="rounded-full bg-surface-muted px-3 py-1.5">
      <AppText className="text-label-sm font-medium text-foreground">{label}</AppText>
    </AppView>
  );
}

/**
 * While looking for a driver, what was booked at a glance: where it goes, then the drive time,
 * the total (including any tip) with how it'll be paid, Priority tag when active, and the goods.
 */
export function SearchingTripFacts({ order }: { order: Order }) {
  const drop = order.stops.length > 1 ? order.stops.at(-1)?.label : order.drop.label;
  const total = getOrderPayableTotal(order);
  const splitLine = formatPaymentSplitLine(order);
  const facts = [
    order.etaMinutes ? `~${order.etaMinutes} min drive` : null,
    total != null ? `${formatFare(total)} · ${formatPaymentMethodLabel(order)}` : null,
    splitLine,
    order.goodsLabel,
  ].filter((fact): fact is string => Boolean(fact));

  if (!drop && facts.length === 0 && !order.isPriority) return null;

  return (
    <AppView className="mt-3 border-t border-divider pt-3">
      {drop ? (
        <AppView row className="items-center">
          <PinGlyph kind="drop" size={14} />
          <AppText
            numberOfLines={1}
            className="ml-2 flex-1 text-label-sm text-foreground-secondary"
          >
            {order.stops.length > 1 ? `${order.stops.length} stops · ` : ''}
            {drop}
          </AppText>
        </AppView>
      ) : null}
      {facts.length > 0 || order.isPriority ? (
        <AppView row className="mt-3 flex-wrap items-center gap-2">
          {order.isPriority ? <StatusTag label="Priority" tone="brand" /> : null}
          {facts.map((fact) => (
            <Fact key={fact} label={fact} />
          ))}
        </AppView>
      ) : null}
    </AppView>
  );
}

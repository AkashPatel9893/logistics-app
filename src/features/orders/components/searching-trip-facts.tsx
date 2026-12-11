import { PinGlyph } from '@/components/media';
import { AppText, AppView } from '@/components/ui';
import type { Order } from '@/types/api-models';
import { formatFare } from '@/utils/format';

const PAYMENT_LABEL: Record<Order['payment']['chosenMethod'], string> = {
  CASH: 'Cash',
  UPI: 'UPI',
  ONLINE: 'Online',
};

function Fact({ label }: { label: string }) {
  return (
    <AppView className="rounded-full bg-surface-muted px-3 py-1.5">
      <AppText className="text-label-sm font-medium text-foreground">{label}</AppText>
    </AppView>
  );
}

/**
 * While looking for a driver, what was booked at a glance: where it goes, then the distance, the
 * drive time, the total with how it'll be paid (total only, no breakdown) and the goods. No pickup
 * ETA: there is no driver yet.
 */
export function SearchingTripFacts({ order }: { order: Order }) {
  const drop = order.stops.length > 1 ? order.stops.at(-1)?.label : order.drop.label;
  const facts = [
    order.pricing.distanceKm ? `${order.pricing.distanceKm} km` : null,
    order.etaMinutes ? `~${order.etaMinutes} min drive` : null,
    order.pricing.payable != null
      ? `${formatFare(order.pricing.payable)} · ${PAYMENT_LABEL[order.payment.chosenMethod]}`
      : null,
    order.goodsLabel,
  ].filter((fact): fact is string => Boolean(fact));

  if (!drop && facts.length === 0) return null;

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
      {facts.length ? (
        <AppView row className="mt-3 flex-wrap gap-2">
          {facts.map((fact) => (
            <Fact key={fact} label={fact} />
          ))}
        </AppView>
      ) : null}
    </AppView>
  );
}

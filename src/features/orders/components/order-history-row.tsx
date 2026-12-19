import type { ReactNode } from 'react';

import { Skeleton } from '@/components/feedback';
import { VehicleImage } from '@/components/media/vehicle-image';
import { AppPressable, AppText, AppView, StatusTag } from '@/components/ui';
import type { Order } from '@/types/api-models';
import { cn } from '@/utils/cn';

import { useOrderVehicle } from '../hooks/use-order-vehicle';
import { orderAmountLabel } from '../order-amount';
import { orderClock, orderClockParts, orderDayParts } from '../order-dates';
import { formatPaymentSplitLine, ORDER_STAGE_LABEL } from '../order-stage-labels';
import { statusTone } from './order-card';

/** Where the row sits on its day's timeline: no line above the first trip or below the last. */
export interface TimelinePosition {
  isFirst: boolean;
  isLast: boolean;
}

export interface OrderHistoryRowProps {
  order: Order;
  onPress: (order: Order) => void;
  /** Draw the time and a dot on a line down the left, joining the day's trips. */
  timeline?: TimelinePosition;
  /** Put the date in the card; off under a day heading, which already says it. */
  showDate?: boolean;
  /** Bottom right of the card, e.g. the "↻ Rebook" pill. */
  action?: ReactNode;
  /** On the far right of the card, e.g. a chevron on Help. */
  trailing?: ReactNode;
  /** What a tap does, for screen readers: "Open details" in Orders, "Get help" on Help. */
  pressHint?: string;
}

/** "Finding driver" also while Ryno keeps re-offering a trip nobody took yet. */
function statusLabel(order: Order): string {
  return ORDER_STAGE_LABEL[order.status];
}

function StatusPills({ order }: { order: Order }) {
  return (
    <AppView row className="flex-wrap items-center gap-1.5">
      <StatusTag label={statusLabel(order)} tone={statusTone(order.status)} />
      {order.isPriority ? <StatusTag label="Priority" tone="brand" /> : null}
    </AppView>
  );
}

/** The left rail: "5:14" over "AM", then a dot on a line that runs on to the next trip. */
function TimelineRail({ iso, position }: { iso: string | null; position: TimelinePosition }) {
  const clock = orderClockParts(iso);
  return (
    <>
      <AppView className="w-[60px] items-end self-stretch pr-2.5 pt-3">
        <AppText
          numberOfLines={1}
          maxFontSizeMultiplier={1.15}
          className="text-label-sm font-semibold tabular-nums text-foreground"
        >
          {clock?.time}
        </AppText>
        <AppText maxFontSizeMultiplier={1.15} className="text-label-xs text-muted">
          {clock?.meridiem}
        </AppText>
      </AppView>
      <AppView className="relative w-3 self-stretch">
        {position.isFirst ? null : (
          <AppView className="absolute left-[5px] top-0 h-[19px] w-0.5 bg-border" />
        )}
        {position.isLast ? null : (
          <AppView className="absolute bottom-0 left-[5px] top-[19px] w-0.5 bg-border" />
        )}
        <AppView className="absolute left-px top-[15px] size-2.5 rounded-full bg-brand" />
      </AppView>
    </>
  );
}

/**
 * One trip as a soft grey card: the vehicle picture (no tile behind it), the drop place with the
 * price on the right, the vehicle (with the date and time when there's no timeline), then the
 * status as a tinted pill and an optional action. On the Orders list the cards hang off a
 * timeline: the time and a dot on a line that joins the day's trips.
 */
export function OrderHistoryRow({
  order,
  onPress,
  timeline,
  showDate = true,
  action,
  trailing,
  pressHint = 'Open details',
}: OrderHistoryRowProps) {
  const vehicle = useOrderVehicle(order);
  const day = orderDayParts(order.createdAt);
  const clock = orderClock(order.createdAt);
  const amount = orderAmountLabel(order);
  const place = order.drop.label || order.pickup.label || `Order #${order.number}`;
  const status = statusLabel(order);
  const dayText = day ? `${day.day} ${day.month}` : null;
  const date = [dayText, clock].filter(Boolean).join(' · ');
  // On a timeline the time is on the rail, so the card only needs the day (when not under a heading).
  const when = timeline ? (showDate ? dayText : null) : showDate ? date : clock;
  const meta = [when, vehicle.name].filter(Boolean).join(' · ');
  const splitLine =
    order.status !== 'cancelled' && order.status !== 'delivery_failed'
      ? formatPaymentSplitLine(order)
      : null;

  return (
    <AppView className="flex-row">
      {timeline ? <TimelineRail iso={order.createdAt} position={timeline} /> : null}
      <AppView className={cn('flex-1', timeline ? 'mb-3 ml-2' : 'mb-2.5')}>
        <AppPressable
          onPress={() => onPress(order)}
          pressScale={0.98}
          accessibilityRole="button"
          accessibilityLabel={`${vehicle.name} to ${place}, ${date}, ${status}. ${pressHint}`}
          className={cn(
            'rounded-2xl bg-grouped p-3',
            action ? 'flex-col' : 'flex-row items-center',
          )}
        >
          <AppView row className={cn('items-start', !action && 'flex-1')}>
            <AppView center className="mr-3 h-12 w-16 shrink-0">
              <VehicleImage
                imageUrl={vehicle.imageUrl}
                code={vehicle.code}
                style={{ width: 64, height: 48 }}
              />
            </AppView>
            <AppView className="min-w-0 flex-1">
              <AppView row className="items-start">
                <AppText
                  numberOfLines={1}
                  className="flex-1 pr-2 text-label-md font-semibold text-foreground"
                >
                  {place}
                </AppText>
                {amount ? (
                  <AppText className="shrink-0 text-label-md font-semibold tabular-nums text-foreground">
                    {amount}
                  </AppText>
                ) : null}
              </AppView>
              <AppText numberOfLines={1} className="mt-0.5 text-label-sm text-muted">
                {meta}
              </AppText>
              {splitLine ? (
                <AppText numberOfLines={1} className="mt-0.5 text-label-xs font-medium text-brand">
                  {splitLine}
                </AppText>
              ) : null}
              {action ? null : (
                <AppView className="mt-2">
                  <StatusPills order={order} />
                </AppView>
              )}
            </AppView>
          </AppView>
          {action ? (
            <AppView row className="mt-2.5 flex-wrap items-center justify-between gap-2">
              <StatusPills order={order} />
              <AppView className="ml-auto">{action}</AppView>
            </AppView>
          ) : null}
          {trailing ? <AppView className="ml-2 shrink-0 self-center">{trailing}</AppView> : null}
        </AppPressable>
      </AppView>
    </AppView>
  );
}

export function OrderHistoryRowSkeleton({ timeline = false }: { timeline?: boolean }) {
  return (
    <AppView className="flex-row">
      {timeline ? (
        <AppView className="w-[72px] items-end pr-4 pt-3">
          <Skeleton className="h-3.5 w-10 rounded-md" />
          <Skeleton className="mt-1 h-2.5 w-6 rounded-md" />
        </AppView>
      ) : null}
      <AppView
        row
        className={cn(
          'flex-1 items-start rounded-2xl bg-grouped p-3',
          timeline ? 'mb-3 ml-2' : 'mb-2.5',
        )}
      >
        <Skeleton className="mr-3 h-12 w-16 rounded-xl" />
        <AppView className="flex-1 gap-2 pt-1">
          <Skeleton className="h-4 w-3/5 rounded-md" />
          <Skeleton className="h-3 w-2/5 rounded-md" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </AppView>
      </AppView>
    </AppView>
  );
}

import { AppText, AppView } from '@/components/ui';
import type { OrderStatus } from '@/types/api-models';
import { useNow } from '@/hooks/use-now';
import { cn } from '@/utils/cn';

import { TRACKING_STEPS } from '../order-stage-labels';

const STAGE_ORDER: OrderStatus[] = [
  'searching',
  'heading_to_pickup',
  'arrived_at_pickup',
  'pickup_complete',
  'arrived_at_drop',
  'awaiting_payment',
  'delivered',
];

/**
 * While looking for a driver: one bar that fills from the search start (`requestedAt`) to when Ryno
 * stops searching (`searchExpiresAt`), ticking every second.
 */
export function SearchProgressBar({ startedAt, endsAt }: { startedAt: string; endsAt: string }) {
  const now = useNow(1_000);
  const start = Date.parse(startedAt);
  const end = Date.parse(endsAt);
  const fraction = end > start ? Math.min(1, Math.max(0, (now - start) / (end - start))) : 0;

  return (
    <AppView
      accessibilityRole="progressbar"
      accessibilityLabel="Looking for drivers"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(fraction * 100) }}
      className="mt-3 h-1 overflow-hidden rounded-full bg-border"
    >
      <AppView
        className="h-full rounded-full bg-brand"
        style={{ width: `${Math.max(fraction, 0.02) * 100}%` }}
      />
    </AppView>
  );
}

export function TrackingProgressBar({ stage }: { stage: OrderStatus }) {
  if (
    stage === 'cancelled' ||
    stage === 'delivery_failed' ||
    stage === 'payment_failed' ||
    stage === 'unknown'
  )
    return null;
  const currentIndex = STAGE_ORDER.indexOf(stage);

  return (
    <AppView row className="mt-3 gap-1.5">
      {TRACKING_STEPS.map((step) => (
        <AppView
          key={step.id}
          className={cn(
            'h-1 flex-1 rounded-full',
            STAGE_ORDER.indexOf(step.id) <= currentIndex ? 'bg-brand' : 'bg-border',
          )}
        />
      ))}
    </AppView>
  );
}

export function TrackingTimeline({ stage }: { stage: OrderStatus }) {
  if (stage === 'cancelled') {
    return (
      <AppView className="mt-4 flex-row items-start py-1.5">
        <AppView className="mr-3 mt-1.5 size-2.5 shrink-0 rounded-full bg-danger" />
        <AppText className="flex-1 text-label-sm font-semibold text-danger">Trip cancelled</AppText>
      </AppView>
    );
  }

  const currentIndex = STAGE_ORDER.indexOf(stage);

  return (
    <AppView className="mt-4">
      {TRACKING_STEPS.map((step) => {
        const isComplete = STAGE_ORDER.indexOf(step.id) <= currentIndex;
        return (
          <AppView key={step.id} className="flex-row items-start py-1.5">
            <AppView
              className={cn(
                'mr-3 mt-1.5 size-2.5 shrink-0 rounded-full',
                isComplete ? 'bg-brand' : 'bg-border',
              )}
            />
            <AppText
              className={cn(
                'flex-1 text-label-sm',
                isComplete ? 'font-semibold text-foreground' : 'font-medium text-subtle',
              )}
            >
              {step.label}
            </AppText>
          </AppView>
        );
      })}
    </AppView>
  );
}

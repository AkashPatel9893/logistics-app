import { Skeleton } from '@/components/feedback';
import { AppPressable, AppText, AppView } from '@/components/ui';
import { cn } from '@/utils/cn';
import { formatOrderTime } from '@/utils/format';

import { useOrderStatusHistory } from '../hooks/use-order-actions';
import { timelineSteps } from '../order-timeline-labels';

/**
 * "Trip timeline": every status the order went through with its time, oldest first, as dots
 * joined by a line. Cancelled shows who cancelled it and why. Hidden when there is no history.
 */
export function OrderStatusTimeline({ orderId }: { orderId: string }) {
  const history = useOrderStatusHistory(orderId);

  if (history.isPending) return <Skeleton className="mt-8 h-40 rounded-3xl" />;
  if (history.isError) {
    return (
      <AppPressable
        onPress={() => history.refetch()}
        accessibilityRole="button"
        className="mt-8 rounded-3xl bg-surface p-4"
      >
        <AppText className="text-[14px] text-muted">
          Trip timeline could not be loaded. Tap to retry.
        </AppText>
      </AppPressable>
    );
  }

  const steps = timelineSteps(history.data);
  if (steps.length === 0) return null;

  return (
    <AppView className="mt-8">
      <AppText
        accessibilityRole="header"
        className="mb-3 text-[24px] font-bold tracking-tight text-foreground"
      >
        Trip timeline
      </AppText>
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        const time = Number.isFinite(Date.parse(step.at))
          ? formatOrderTime(Date.parse(step.at))
          : '';
        return (
          <AppView
            key={step.key}
            row
            accessible
            accessibilityLabel={[step.label, step.detail, time].filter(Boolean).join('. ')}
          >
            <AppView className="w-6 items-center">
              <AppView
                className={cn(
                  'mt-1.5 size-3 rounded-full',
                  step.tone === 'bad' ? 'bg-danger' : last ? 'bg-success' : 'bg-foreground',
                )}
              />
              {last ? null : <AppView className="my-1 w-0.5 flex-1 bg-border" />}
            </AppView>
            <AppView className={cn('ml-3 flex-1', last ? 'pb-1' : 'pb-5')}>
              <AppView row className="items-start justify-between gap-3">
                <AppText
                  className={cn(
                    'flex-1 text-[16px] text-foreground',
                    last && 'font-semibold',
                    step.tone === 'bad' && 'text-danger',
                  )}
                >
                  {step.label}
                </AppText>
                <AppText className="text-[13px] tabular-nums text-muted">{time}</AppText>
              </AppView>
              {step.detail ? (
                <AppText className="mt-0.5 text-[14px] text-foreground-secondary">
                  {step.detail}
                </AppText>
              ) : null}
            </AppView>
          </AppView>
        );
      })}
    </AppView>
  );
}

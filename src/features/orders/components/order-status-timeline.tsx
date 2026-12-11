import { Skeleton } from '@/components/feedback';
import { AppPressable, AppText, AppView } from '@/components/ui';
import { cn } from '@/utils/cn';

import { useOrderStatusHistory } from '../hooks/use-order-actions';
import { timelineSteps } from '../order-timeline-labels';

/**
 * "Trip timeline": the steps the order went through, oldest first, as dots joined by a line (no
 * times). Cancelled shows who cancelled it and why. Hidden when there is no history.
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
        <AppText className="text-label-sm text-muted">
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
        className="mb-3 text-heading-sm font-bold tracking-tight text-foreground"
      >
        Trip timeline
      </AppText>
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        return (
          <AppView
            key={step.key}
            accessible
            accessibilityLabel={[step.label, step.detail].filter(Boolean).join('. ')}
            className="flex-row items-stretch"
          >
            <AppView className="w-6 items-center">
              <AppView
                className={cn(
                  'mt-1.5 size-2.5 rounded-full',
                  step.tone === 'bad' ? 'bg-danger' : last ? 'bg-success' : 'bg-foreground',
                )}
              />
              {last ? null : <AppView className="my-1 w-0.5 flex-1 bg-border" />}
            </AppView>
            <AppView className={cn('ml-3 flex-1', last ? 'pb-1' : 'pb-5')}>
              <AppText
                className={cn(
                  'text-label-md text-foreground',
                  last && 'font-semibold',
                  step.tone === 'bad' && 'text-danger',
                )}
              >
                {step.label}
              </AppText>
              {step.detail ? (
                <AppText className="mt-0.5 text-label-sm text-foreground-secondary">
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

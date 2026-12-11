import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import type { OrderStopProgress } from '@/types/api-models';
import { cn } from '@/utils/cn';

const STATUS_TEXT: Record<OrderStopProgress['status'], string> = {
  pending: 'On the way',
  arrived: 'Driver at this stop',
  completed: 'Delivered',
};

export function StopProgressList({
  stops,
  onShare,
}: {
  stops: OrderStopProgress[];
  onShare: (stop: OrderStopProgress) => void;
}) {
  return (
    <AppView className="mt-3 gap-2.5 rounded-2xl border border-divider bg-surface p-3">
      {stops.map((stop) => {
        const done = stop.status === 'completed';
        return (
          <AppView key={stop.number} className="flex-row items-center">
            <AppView
              center
              className={cn(
                'mr-3 size-7 shrink-0 rounded-full',
                done ? 'bg-success' : 'bg-foreground-secondary',
              )}
            >
              {done ? (
                <Icon name="checkmark" size={13} tone="brand-foreground" />
              ) : (
                <AppText
                  maxFontSizeMultiplier={1.1}
                  className="text-label-xs font-bold text-background"
                >
                  {stop.number}
                </AppText>
              )}
            </AppView>
            <AppView className="flex-1 pr-2">
              <AppText numberOfLines={1} className="text-label-sm font-bold text-foreground">
                {stop.label || `Stop ${stop.number}`}
              </AppText>
              <AppText numberOfLines={1} className="text-label-xs text-muted">
                {[stop.contactName, STATUS_TEXT[stop.status]].filter(Boolean).join(' · ')}
              </AppText>
            </AppView>
            {!done && stop.code && stop.id ? (
              <AppPressable
                onPress={() => onShare(stop)}
                pressScale={0.95}
                accessibilityRole="button"
                accessibilityLabel={`Share code for ${stop.label}`}
                className="shrink-0 items-end rounded-xl p-2 active:bg-surface-muted"
              >
                <AppText
                  accessibilityLabel={`Delivery code ${stop.code.split('').join(' ')}`}
                  className="-mr-[3px] text-label-md font-bold tabular-nums tracking-[3px] text-foreground"
                >
                  {stop.code}
                </AppText>
                <AppText className="text-label-xs font-semibold text-brand-strong">Share</AppText>
              </AppPressable>
            ) : null}
          </AppView>
        );
      })}
    </AppView>
  );
}

import { AppPressable, AppText, AppView, Icon, StatusTag } from '@/components/ui';
import type { OrderStopProgress } from '@/types/api-models';
import { cn } from '@/utils/cn';

const STATUS_TEXT: Record<OrderStopProgress['status'], string> = {
  pending: 'On the way',
  arrived: 'Driver at this stop',
  code_verified: 'Code verified',
  completed: 'Delivered',
  failed: 'Delivery failed',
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
        const verified = stop.status === 'code_verified';
        const failed = stop.status === 'failed';
        const canShareCode =
          !done && !verified && !failed && Boolean(stop.code) && Boolean(stop.id);

        return (
          <AppView key={stop.id || String(stop.number)} className="flex-row items-center">
            <AppView
              center
              className={cn(
                'mr-3 size-7 shrink-0 rounded-full',
                done || verified ? 'bg-success' : failed ? 'bg-danger' : 'bg-brand',
              )}
            >
              {done || verified ? (
                <Icon name="checkmark" size={13} tone="brand-foreground" />
              ) : failed ? (
                <Icon name="xmark.circle.fill" size={14} tone="brand-foreground" />
              ) : (
                <AppText
                  maxFontSizeMultiplier={1.1}
                  className="text-label-xs font-bold text-brand-foreground"
                >
                  {stop.number}
                </AppText>
              )}
            </AppView>
            <AppView className="flex-1 pr-2">
              <AppText numberOfLines={1} className="text-label-sm font-bold text-foreground">
                {stop.label || `Stop ${stop.number}`}
              </AppText>
              <AppText
                numberOfLines={1}
                className={cn('text-label-xs', failed ? 'text-danger' : 'text-muted')}
              >
                {[stop.contactName, STATUS_TEXT[stop.status]].filter(Boolean).join(' · ')}
              </AppText>
            </AppView>
            {verified ? (
              <StatusTag label="Verified" tone="success" />
            ) : failed ? (
              <StatusTag label="Failed" tone="danger" />
            ) : canShareCode ? (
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

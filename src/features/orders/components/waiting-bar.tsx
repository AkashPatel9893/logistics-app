import { AppText, AppView, Icon } from '@/components/ui';
import { useNow } from '@/hooks/use-now';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';

const LOW_TIME_SECONDS = 5 * 60;

function clockParts(totalSeconds: number): [string, string, string] {
  const s = Math.max(0, Math.floor(totalSeconds));
  const pad = (n: number) => String(n).padStart(2, '0');
  return [pad(Math.floor(s / 3600)), pad(Math.floor((s % 3600) / 60)), pad(s % 60)];
}

function TimerDigits({ seconds, toneClass }: { seconds: number; toneClass: string }) {
  // Hours only once they count: an always-"00" column squeezed the title to "Loading ti…".
  const showHours = seconds >= 3600;
  const parts = showHours ? clockParts(seconds) : clockParts(seconds).slice(1);
  const units = showHours ? ['HR', 'MIN', 'SEC'] : ['MIN', 'SEC'];
  return (
    <AppView row className="items-start">
      {parts.map((part, i) => (
        <AppView key={units[i]} row className="items-start">
          {i > 0 ? (
            <AppText className={cn('px-1 text-heading-xs font-bold', toneClass)}>:</AppText>
          ) : null}
          <AppView className="min-w-[34px] items-center">
            <AppText
              maxFontSizeMultiplier={1.1}
              style={{ fontVariant: ['tabular-nums'] }}
              className={cn('text-heading-xs font-bold', toneClass)}
            >
              {part}
            </AppText>
            <AppText maxFontSizeMultiplier={1.1} className="text-label-xs font-semibold text-muted">
              {units[i]}
            </AppText>
          </AppView>
        </AppView>
      ))}
    </AppView>
  );
}

export interface WaitingBarProps {
  /** When the waiting at this stop started (driver arrived). */
  arrivedAt: string;
  /** Free time ends here; charging starts after it. */
  freeWaitingUntil: string;
  ratePerMinute?: number | null;
  stopType?: 'pickup' | 'drop';
  className?: string;
}

/**
 * The loading / unloading timer while the driver waits at a stop: the time waited so far as
 * HH:MM:SS, a bar that fills up to the free limit (amber near the end, red once paid time starts),
 * and "₹6/min after free 130 min" under it. Every number comes from the trip's own waiting data.
 */
export function WaitingBar({
  arrivedAt,
  freeWaitingUntil,
  ratePerMinute,
  stopType,
  className,
}: WaitingBarProps) {
  const now = useNow(1_000);
  const startMs = Date.parse(arrivedAt);
  const freeEndMs = Date.parse(freeWaitingUntil);
  if (!Number.isFinite(startMs) || !Number.isFinite(freeEndMs)) return null;

  const freeMs = Math.max(0, freeEndMs - startMs);
  const elapsedSeconds = Math.max(0, (now - startMs) / 1_000);
  const leftSeconds = (freeEndMs - now) / 1_000;
  const overtime = leftSeconds <= 0;
  const lowTime = !overtime && leftSeconds <= LOW_TIME_SECONDS;
  const progress = freeMs > 0 ? Math.min(1, (now - startMs) / freeMs) : 1;
  const freeMinutes = Math.round(freeMs / 60_000);

  const title =
    stopType === 'pickup'
      ? 'Loading time'
      : stopType === 'drop'
        ? 'Unloading time'
        : 'Waiting time';
  const toneClass = overtime ? 'text-danger' : lowTime ? 'text-warning' : 'text-success';
  const barClass = overtime ? 'bg-danger' : lowTime ? 'bg-warning' : 'bg-success';
  const iconTone = overtime ? 'danger' : lowTime ? 'warning' : 'success';
  const hasRate = ratePerMinute != null && ratePerMinute > 0;
  const footer = hasRate
    ? freeMinutes > 0
      ? `${formatFare(ratePerMinute)}/min after free ${freeMinutes} min`
      : `${formatFare(ratePerMinute)}/min waiting charge`
    : freeMinutes > 0
      ? `${freeMinutes} min free`
      : null;

  return (
    <AppView
      accessible
      accessibilityRole="timer"
      accessibilityLabel={`${title}: ${Math.floor(elapsedSeconds / 60)} minutes so far. ${
        overtime ? 'Free time is over.' : `${Math.ceil(leftSeconds / 60)} free minutes left.`
      } ${footer ?? ''}`}
      className={cn('rounded-2xl border border-border/60 bg-surface', className)}
    >
      <AppView row className="items-center justify-between px-4 pb-2.5 pt-3">
        <AppView row className="flex-1 items-center gap-2 pr-3">
          <Icon name="clock" size={18} tone={iconTone} />
          <AppText numberOfLines={1} className="flex-1 text-label-md font-semibold text-foreground">
            {title}
          </AppText>
        </AppView>
        <TimerDigits seconds={elapsedSeconds} toneClass={toneClass} />
      </AppView>

      <AppView className="mx-4 h-1.5 overflow-hidden rounded-full bg-border">
        <AppView
          className={cn('h-full rounded-full', barClass)}
          style={{ width: `${progress * 100}%` }}
        />
      </AppView>

      {footer ? (
        <AppText
          className={cn(
            'px-4 pb-3 pt-2 text-center text-label-sm font-medium',
            overtime ? 'text-danger' : 'text-foreground-secondary',
          )}
        >
          {overtime && hasRate ? 'Paid time · ' : null}
          {footer}
        </AppText>
      ) : (
        <AppView className="h-3" />
      )}
    </AppView>
  );
}

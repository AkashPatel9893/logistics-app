import { Skeleton } from '@/components/feedback';
import { VehicleImage } from '@/components/media/vehicle-image';
import { AppPressable, AppText, AppView, Icon, SplitLineText, StatusTag } from '@/components/ui';
import type { RideQuoteOption } from '@/types/api-models';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';

export interface RideOptionRowProps {
  option: RideQuoteOption;
  isSelected: boolean;
  now: number;
  onPress: () => void;
}

function extractCapacity(description: string): string | null {
  const match = description.match(/([\d.,]+\s?(?:kg|t))/i);
  return match ? match[1] : null;
}

function formatClockTime(timestampMs: number): string {
  const date = new Date(timestampMs);
  const hours24 = date.getHours();
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours12}:${minutes} ${period}`;
}

export function RideOptionRow({ option, isSelected, now, onPress }: RideOptionRowProps) {
  const total = option.breakdown.total;
  const price = formatFare(total);
  const hasDiscount = Boolean(option.coupon?.valid && option.fare > total);
  const originalPrice = hasDiscount ? formatFare(option.fare) : null;
  const capacity = extractCapacity(option.description);

  const eta = (() => {
    if (option.tripMinutes !== null) {
      const dropClock = formatClockTime(
        now + ((option.etaMinutes ?? 0) + option.tripMinutes) * 60_000,
      );
      if (option.etaMinutes !== null) {
        return `${dropClock} drop-off · ${option.etaMinutes} min away`;
      }
      return `${dropClock} drop-off · ${option.tripMinutes} min`;
    }
    if (option.etaMinutes !== null) return `${option.etaMinutes} min away`;
    return '';
  })();

  const label = [
    option.isRecommended && 'Best fit',
    option.name,
    capacity && `up to ${capacity}`,
    price,
    eta,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <AppPressable
      onPress={onPress}
      pressScale={0.99}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: isSelected }}
      className={cn(
        'mx-3 flex-row items-start rounded-2xl border-2 px-3 py-3',
        isSelected ? 'border-brand bg-brand-soft' : 'border-transparent',
      )}
    >
      <AppView center className="mr-2.5 h-[44px] w-[58px] self-center">
        <VehicleImage
          imageUrl={option.imageUrl}
          code={option.vehicleCode}
          style={{ width: 56, height: 42 }}
        />
      </AppView>

      <AppView className="flex-1 pr-2">
        <AppView row className="items-center gap-1.5">
          <AppText
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            className="shrink text-label-lg font-bold tracking-[-0.2px] text-foreground"
          >
            {option.name}
          </AppText>
          {capacity ? (
            <AppView row className="shrink-0 items-center gap-0.5">
              <Icon name="shippingbox.fill" size={11} tone="muted" />
              <AppText className="text-label-xs text-muted">{capacity}</AppText>
            </AppView>
          ) : null}
        </AppView>
        {/* "1:11 AM drop-off · 29 min away": breaks at the dot when it doesn't fit. */}
        {eta ? (
          <SplitLineText
            parts={eta.split(' · ')}
            className="text-label-sm text-muted"
            containerClassName="mt-0.5"
          />
        ) : null}
      </AppView>

      <AppView className="shrink-0 items-end">
        <AppView row className="items-center gap-1">
          {hasDiscount ? <Icon name="tag.fill" size={13} tone="brand" /> : null}
          <AppText className="text-label-lg font-bold tracking-[-0.2px] tabular-nums text-foreground">
            {price}
          </AppText>
        </AppView>
        {originalPrice ? (
          <AppText className="text-label-xs tabular-nums text-muted line-through">
            {originalPrice}
          </AppText>
        ) : null}
        {option.isRecommended ? (
          <StatusTag
            label="Best fit"
            tone="brand"
            className={cn(
              'mt-1 self-end px-2 py-0.5',
              isSelected && 'border border-brand-border bg-surface',
            )}
          />
        ) : null}
      </AppView>
    </AppPressable>
  );
}

export function RideOptionsSkeleton() {
  return (
    <AppView className="px-3">
      {[0, 1, 2, 3].map((key) => (
        <AppView key={key} row className="items-center rounded-2xl px-3 py-3">
          <Skeleton className="mr-2.5 h-[44px] w-[58px] rounded-xl" />
          <AppView className="flex-1 gap-2 pr-2">
            <Skeleton className="h-4 w-28 rounded-md" />
            <Skeleton className="h-3 w-24 rounded-md" />
          </AppView>
          <Skeleton className="h-5 w-14 rounded-md" />
        </AppView>
      ))}
    </AppView>
  );
}

import { Skeleton } from '@/components/feedback';
import { VehicleImage } from '@/components/media/vehicle-image';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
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
        'mx-3 flex-row items-center rounded-2xl border-2 px-3 py-3',
        isSelected ? 'border-foreground' : 'border-transparent',
      )}
    >
      <AppView center className="mr-3 h-[52px] w-[70px]">
        <VehicleImage
          imageUrl={option.imageUrl}
          code={option.vehicleCode}
          style={{ width: 68, height: 50 }}
        />
      </AppView>

      <AppView className="flex-1 pr-2">
        <AppView row className="items-center gap-1.5">
          <AppText
            numberOfLines={1}
            className="shrink text-[18px] font-bold tracking-[-0.2px] text-foreground"
          >
            {option.name}
          </AppText>
          {capacity ? (
            <AppView row className="items-center gap-0.5">
              <Icon name="shippingbox.fill" size={11} tone="muted" />
              <AppText className="text-[12px] text-muted">{capacity}</AppText>
            </AppView>
          ) : null}
        </AppView>
        {eta ? (
          <AppText numberOfLines={1} className="mt-0.5 text-[14px] text-muted">
            {eta}
          </AppText>
        ) : null}
      </AppView>

      <AppView className="items-end">
        <AppView row className="items-center gap-1">
          {hasDiscount ? <Icon name="tag.fill" size={13} tone="brand" /> : null}
          <AppText className="text-[18px] font-bold tracking-[-0.2px] tabular-nums text-foreground">
            {price}
          </AppText>
        </AppView>
        {originalPrice ? (
          <AppText className="text-[12px] tabular-nums text-muted line-through">
            {originalPrice}
          </AppText>
        ) : null}
        {option.isRecommended ? (
          <AppView className="mt-1 rounded-md bg-brand-soft px-1.5 py-0.5">
            <AppText className="text-[12px] font-bold text-brand-strong">Best fit</AppText>
          </AppView>
        ) : null}
      </AppView>
    </AppPressable>
  );
}

export function RideOptionsSkeleton() {
  return (
    <AppView className="px-4">
      {[0, 1, 2, 3].map((key) => (
        <AppView key={key} row className="my-1 items-center rounded-2xl px-3 py-3">
          <Skeleton className="mr-3.5 h-[52px] w-[74px] rounded-xl" />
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

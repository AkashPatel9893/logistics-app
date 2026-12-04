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
      if (option.etaMinutes !== null) return `${dropClock} · ${option.etaMinutes} min away`;
      return `${dropClock} · ${option.tripMinutes} min`;
    }
    if (option.etaMinutes !== null) return `${option.etaMinutes} min`;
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
        'mx-4 flex-row items-center rounded-2xl border-[3px] bg-surface p-4',
        isSelected ? 'border-brand' : 'border-transparent',
      )}
    >
      <AppView center className="mr-3.5 h-[56px] w-[74px]">
        <VehicleImage
          imageUrl={option.imageUrl}
          code={option.vehicleCode}
          style={{ width: 72, height: 54 }}
        />
      </AppView>

      <AppView className="flex-1 pr-2">
        <AppView row className="items-center gap-1.5">
          <AppText
            numberOfLines={1}
            className="text-[17px] font-semibold tracking-[-0.2px] text-foreground"
          >
            {option.name}
          </AppText>
          {capacity ? (
            <AppView row className="items-center gap-0.5">
              <Icon name="shippingbox.fill" size={11} tone="muted" />
              <AppText className="text-[12px] font-normal text-muted">{capacity}</AppText>
            </AppView>
          ) : null}
        </AppView>

        {eta ? (
          <AppText numberOfLines={1} className="mt-0.5 text-[14px] font-normal">
            {eta}
          </AppText>
        ) : null}

        {option.isRecommended ? (
          <AppView row className="mt-1.5 items-center">
            <AppView row className="items-center gap-1 rounded-[6px] bg-brand px-2 py-0.5">
              <Icon name="star.fill" size={9.5} tone="brand-foreground" />
              <AppText className="text-[11px] font-semibold text-brand-foreground">
                Best fit
              </AppText>
            </AppView>
          </AppView>
        ) : null}
      </AppView>

      <AppView className="items-end self-start pt-0.5">
        <AppView row className="items-center gap-1">
          {hasDiscount ? <Icon name="tag.fill" size={13} tone="brand" /> : null}
          <AppText className="text-[18px] font-medium tracking-[-0.2px] tabular-nums text-foreground">
            {price}
          </AppText>
        </AppView>
        {originalPrice ? (
          <AppText className="mt-0.5 text-[12.5px] font-normal tabular-nums text-muted line-through">
            {originalPrice}
          </AppText>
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

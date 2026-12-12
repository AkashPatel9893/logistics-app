import { Skeleton } from '@/components/feedback';
import { VehicleImage } from '@/components/media/vehicle-image';
import { AppPressable, AppText, AppView, Icon, SplitLineText, StatusTag } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import type { RideQuoteOption, VehicleType } from '@/types/api-models';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';

export interface RideOptionRowProps {
  option: RideQuoteOption;
  cargoSizeCm?: VehicleType['cargoSizeCm'];
  isSelected: boolean;
  now: number;
  onPress: () => void;
}

function extractCapacity(description: string): string | null {
  const match = description.match(/([\d.,]+\s?(?:kg|t))/i);
  return match ? match[1] : null;
}

function formatCargoSize(size: VehicleType['cargoSizeCm']): string | null {
  if (!size) return null;
  return `${size.length}×${size.width}×${size.height} cm`;
}

function formatClockTime(timestampMs: number): string {
  const date = new Date(timestampMs);
  const hours24 = date.getHours();
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours12}:${minutes} ${period}`;
}

export function RideOptionRow({
  option,
  cargoSizeCm,
  isSelected,
  now,
  onPress,
}: RideOptionRowProps) {
  const { t } = useTranslation();
  const total = option.breakdown.total;
  const price = formatFare(total);
  const hasDiscount = Boolean(option.coupon?.valid && option.fare > total);
  const originalPrice = hasDiscount ? formatFare(option.fare) : null;
  const capacity = extractCapacity(option.description);
  const cargoLabel = formatCargoSize(cargoSizeCm ?? null);
  const nearbyLabel =
    option.nearbyCount != null && option.nearbyCount > 0
      ? t('trip.nearbyCount', { count: option.nearbyCount })
      : null;

  const etaParts: string[] = [];
  if (option.tripMinutes !== null) {
    const dropClock = formatClockTime(
      now + ((option.etaMinutes ?? 0) + option.tripMinutes) * 60_000,
    );
    etaParts.push(t('trip.dropOffAt', { time: dropClock }));
    if (option.etaMinutes !== null) {
      etaParts.push(t('trip.minAway', { mins: option.etaMinutes }));
    } else {
      etaParts.push(t('trip.minOnly', { mins: option.tripMinutes }));
    }
  } else if (option.etaMinutes !== null) {
    etaParts.push(t('trip.minAway', { mins: option.etaMinutes }));
  }
  if (nearbyLabel) etaParts.push(nearbyLabel);

  const label = [
    option.isRecommended && t('trip.bestFit'),
    option.name,
    capacity && t('trip.upToCapacity', { capacity }),
    cargoLabel,
    price,
    etaParts.join(', '),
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
        <AppText
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.82}
          className="text-label-md font-bold tracking-[-0.2px] text-foreground"
        >
          {option.name}
        </AppText>
        {capacity || cargoLabel ? (
          <AppView row className="mt-0.5 items-center gap-1">
            <Icon name="shippingbox.fill" size={11} tone="brand" />
            <SplitLineText
              parts={[capacity ? t('trip.upToCapacity', { capacity }) : null, cargoLabel]}
              className="text-label-xs font-medium text-muted"
              containerClassName="flex-1"
            />
          </AppView>
        ) : null}
        {/* "1:11 AM drop-off · 29 min away · 3 nearby": breaks cleanly at the dot when narrow. */}
        {etaParts.length > 0 ? (
          <SplitLineText
            parts={etaParts}
            className="text-label-xs text-muted"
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
            label={t('trip.bestFit')}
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

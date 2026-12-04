import { AppPressable, AppText, AppView, Icon, Skeleton } from '@/components/ui';
import { VehicleImage } from '@/components/vehicle-image';
import type { RideQuoteOption } from '@/lib/api/models';
import { cn } from '@/lib/cn';
import { formatFare } from '@/lib/format';

export interface RideOptionRowProps {
  option: RideQuoteOption;
  isSelected: boolean;
  /** The vehicle picked on Home before this screen: marked so the customer sees their choice. */
  isPrevious?: boolean;
  onPress: () => void;
}

function formatDescription(description: string) {
  return description.replace(/^([\d.,]+\s?(?:kg|t))\s+capacity\b/i, 'Up to $1');
}

export function RideOptionRow({ option, isSelected, isPrevious, onPress }: RideOptionRowProps) {
  const price = formatFare(option.breakdown.total);
  // Driver to pickup (only with a free driver nearby), then the trip itself; neither calls Google.
  const eta = [
    option.etaMinutes !== null ? `${option.etaMinutes} min away` : 'No drivers nearby',
    option.tripMinutes !== null && `${option.tripMinutes} min trip`,
  ]
    .filter(Boolean)
    .join(' · ');
  const description = formatDescription(option.description);
  const featured = option.isRecommended;
  const label = [
    featured && 'Recommended',
    isPrevious && 'Your pick',
    option.name,
    price,
    description,
    eta,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <AppPressable
      onPress={onPress}
      pressScale={0.985}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: isSelected }}
      className={cn(
        'mb-3 flex-row items-center rounded-[20px] border-[1.5px] bg-surface px-3.5 shadow-card-subtle',
        featured ? 'pt-9 pb-5' : 'py-3.5',
        isSelected ? 'border-[2px] border-brand bg-brand-soft' : 'border-border',
      )}
    >
      {featured ? (
        <AppView
          row
          className="absolute top-0 left-0 gap-1 rounded-tl-[18px] rounded-br-[14px] bg-brand px-3 py-1.5"
        >
          <Icon name="star" size={12} tone="brand-foreground" />
          <AppText className="text-[12px] font-bold text-brand-foreground">Recommended</AppText>
        </AppView>
      ) : null}

      <AppView
        center
        className={cn('mr-3.5', featured ? 'h-[92px] w-[120px]' : 'h-[64px] w-[84px]')}
      >
        <VehicleImage
          imageUrl={option.imageUrl}
          code={option.vehicleCode}
          style={featured ? { width: 120, height: 88 } : { width: 84, height: 60 }}
        />
      </AppView>

      <AppView className="flex-1 pr-3">
        <AppView row className="items-center gap-2">
          <AppText
            numberOfLines={1}
            className={cn(
              'shrink font-bold text-foreground',
              featured ? 'text-[20px]' : 'text-[17px]',
            )}
          >
            {option.name}
          </AppText>
          {isPrevious ? (
            <AppView className="rounded-full bg-brand px-2 py-0.5">
              <AppText className="text-[10.5px] font-bold text-brand-foreground">Your pick</AppText>
            </AppView>
          ) : null}
        </AppView>
        {description ? (
          <AppText numberOfLines={1} className="mt-0.5 text-[13px] text-muted">
            {description}
          </AppText>
        ) : null}
        {eta ? (
          <AppView row className="mt-1.5 gap-1.5">
            <Icon name="clock" size={14} tone="muted" />
            <AppText className="text-[13px] font-medium text-muted">{eta}</AppText>
          </AppView>
        ) : null}
      </AppView>

      <AppView className="items-end">
        <AppText
          className={cn(
            'font-bold tabular-nums',
            featured ? 'text-[28px]' : 'text-[24px]',
            isSelected ? 'text-brand' : 'text-foreground',
          )}
        >
          {price}
        </AppText>
        {isSelected ? (
          <AppView row className="mt-1 items-center gap-1">
            <Icon name="checkmark.circle.fill" size={14} tone="brand" />
            <AppText className="text-[11.5px] font-bold text-brand">Selected</AppText>
          </AppView>
        ) : null}
      </AppView>
    </AppPressable>
  );
}

export function RideOptionsSkeleton() {
  return (
    <AppView>
      {[0, 1, 2, 3].map((key) => (
        <AppView
          key={key}
          row
          className="mb-3 rounded-[20px] border-[1.5px] border-border px-3.5 py-3.5"
        >
          <Skeleton className="mr-3.5 h-[60px] w-[84px] rounded-2xl" />
          <AppView className="flex-1 gap-2 pr-3">
            <Skeleton className="h-4 w-28 rounded-md" />
            <Skeleton className="h-3 w-40 rounded-md" />
            <Skeleton className="h-3 w-16 rounded-md" />
          </AppView>
          <Skeleton className="h-6 w-14 rounded-md" />
        </AppView>
      ))}
    </AppView>
  );
}

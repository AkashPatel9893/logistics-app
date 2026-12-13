import { AppPressable, AppText, AppView, Icon, type IconName } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/utils/cn';

import type { DisplayAddress } from '../recent-addresses';

import { placeLine } from '@/utils/place-line';

const LEADING_ICON: Record<DisplayAddress['iconType'], IconName> = {
  recent: 'clock',
  home: 'house',
  work: 'storefront.fill',
  other: 'mappin',
  search: 'location',
};

export interface LocationListItemProps {
  item: DisplayAddress;
  isSelected: boolean;
  /** Kept for caller compatibility; customer UI does not display km distances. */
  distanceKm?: number | null;
  onPress: (item: DisplayAddress) => void;
  onToggleFavorite: (item: DisplayAddress) => void;
}

export function LocationListItem({
  item,
  isSelected,
  onPress,
  onToggleFavorite,
}: LocationListItemProps) {
  const { t } = useTranslation();
  const isFavorite = item.isFavorite;

  return (
    <AppPressable
      onPress={() => onPress(item)}
      accessibilityLabel={`${item.name}, ${item.address}`}
      accessibilityState={{ selected: isSelected }}
      className={cn(
        'flex-row items-center px-3 py-3.5',
        isSelected ? 'bg-surface-muted' : 'active:bg-surface-muted/70',
      )}
    >
      <AppView className="mr-3 w-11 items-center">
        <AppView center className="size-10 rounded-full bg-brand-soft">
          <Icon name={LEADING_ICON[item.iconType]} size={18} tone="brand" />
        </AppView>
      </AppView>

      <AppView className="flex-1 justify-center">
        <AppView className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
          <AppText numberOfLines={1} className="shrink text-label-md font-bold text-foreground">
            {item.name}
          </AppText>

          {item.contactName && item.contactName.toUpperCase() !== 'OTHER' ? (
            <AppView className="flex-row items-center gap-1 rounded-full border border-border/60 bg-surface-muted px-2 py-0.5">
              <Icon name="person.fill" size={10} tone="foreground" />
              <AppText
                numberOfLines={1}
                className="text-label-xs font-bold uppercase tracking-wide text-foreground"
              >
                {item.contactName}
              </AppText>
            </AppView>
          ) : null}
        </AppView>

        <AppText numberOfLines={1} className="mt-1 text-label-sm text-subtle">
          {placeLine(undefined, item.address)}
        </AppText>
      </AppView>

      <AppPressable
        onPress={() => onToggleFavorite(item)}
        pressScale={0.92}
        hitSlop={12}
        accessibilityLabel={
          isFavorite
            ? t('a11y.removeFavorite', { name: item.name })
            : t('a11y.saveFavorite', { name: item.name })
        }
        className="w-14 shrink-0 items-center justify-center pl-2"
      >
        <Icon
          name={isFavorite ? 'heart.fill' : 'heart'}
          size={22}
          tone={isFavorite ? 'brand' : 'icon-subtle'}
        />
        <AppText
          numberOfLines={1}
          className={cn(
            'mt-0.5 text-label-xs font-bold uppercase tracking-wider',
            isFavorite ? 'text-brand' : 'text-subtle',
          )}
        >
          {isFavorite ? t('place.savedTag') : t('place.saveTag')}
        </AppText>
      </AppPressable>
    </AppPressable>
  );
}

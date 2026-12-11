import { AppPressable, AppText, AppView, Icon, type IconName } from '@/components/ui';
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

function formatKm(km: number): string {
  if (km < 1) return `${Math.max(100, Math.round(km * 10) * 100)} m`;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

export interface LocationListItemProps {
  item: DisplayAddress;
  isSelected: boolean;
  /** Km from the pickup (or from you), shown under the icon. */
  distanceKm?: number | null;
  onPress: (item: DisplayAddress) => void;
  onToggleFavorite: (item: DisplayAddress) => void;
}

export function LocationListItem({
  item,
  isSelected,
  distanceKm,
  onPress,
  onToggleFavorite,
}: LocationListItemProps) {
  const isSavedOrFav = item.isFavorite || item.isSaved;

  return (
    <AppPressable
      onPress={() => onPress(item)}
      accessibilityLabel={`${item.name}, ${item.address}`}
      accessibilityState={{ selected: isSelected }}
      className={cn(
        'flex-row items-center px-3 py-3.5',
        isSelected ? 'bg-surface-muted' : 'active:bg-surface-elevated/50',
      )}
    >
      <AppView className="mr-3 w-12 items-center">
        <Icon name={LEADING_ICON[item.iconType]} size={20} tone="foreground" />
        {distanceKm != null ? (
          <AppText numberOfLines={1} className="mt-1 text-label-xs text-muted">
            {formatKm(distanceKm)}
          </AppText>
        ) : null}
      </AppView>

      <AppView className="flex-1 justify-center">
        <AppView className="flex-row items-center flex-wrap">
          <AppText numberOfLines={1} className="text-label-md font-bold text-foreground">
            {item.name}
          </AppText>

          {item.contactName && item.contactName.toUpperCase() !== 'OTHER' ? (
            <AppView className="ml-2 flex-row items-center gap-1 rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 border border-border/40">
              <Icon name="person.fill" size={10} tone="foreground" />
              <AppText className="text-label-xs font-bold uppercase tracking-wider text-foreground">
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
        hitSlop={12}
        accessibilityLabel={isSavedOrFav ? `Unsave ${item.name}` : `Save ${item.name}`}
        className="items-center justify-center pl-3 min-w-[44px]"
      >
        <Icon
          name={isSavedOrFav ? 'heart.fill' : 'heart'}
          size={22}
          tone={isSavedOrFav ? 'brand' : 'icon-subtle'}
        />
        <AppText
          className={cn(
            'mt-0.5 text-label-xs font-bold uppercase tracking-wider',
            isSavedOrFav ? 'text-brand' : 'text-subtle',
          )}
        >
          {isSavedOrFav ? 'SAVED' : 'SAVE'}
        </AppText>
      </AppPressable>
    </AppPressable>
  );
}

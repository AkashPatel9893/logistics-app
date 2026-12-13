import { EmptyState, Skeleton } from '@/components/feedback';
import { AnimatedView } from '@/components/layout';
import { AppView, Divider } from '@/components/ui';
import { useLayoutTransition } from '@/hooks/use-layout-transition';
import { useTranslation } from '@/lib/i18n';
import { fadeEnter, staggerDelay } from '@/theme/motion';
import { distanceKm, type GeoPoint } from '@/utils/geo';

import { type DisplayAddress } from '../hooks/use-address-search';
import { LocationListItem } from './location-list-item';

interface LocationResultsCardProps {
  isLoading: boolean;
  results: DisplayAddress[];
  currentLabel: string;
  showNoResults: boolean;
  isSavedOnly: boolean;
  /** Turns the Saved filter off, so the search covers every place. */
  onShowAll: () => void;
  trimmedQuery: string;
  onSelect: (item: DisplayAddress) => void;
  onToggleFavorite: (item: DisplayAddress) => void;
  /** Where distances are measured from (the pickup, or you); none hides them. */
  distanceFrom?: GeoPoint | null;
}

export function LocationResultsCard({
  isLoading,
  results,
  currentLabel,
  showNoResults,
  isSavedOnly,
  onShowAll,
  trimmedQuery,
  onSelect,
  onToggleFavorite,
  distanceFrom,
}: LocationResultsCardProps) {
  const { t } = useTranslation();
  const resultsLayout = useLayoutTransition();

  if (showNoResults) {
    return (
      <AnimatedView layout={resultsLayout} className="flex-1 justify-center pb-14 pt-6">
        <EmptyState
          illustration="search"
          compact
          title={t('place.noPlacesFound')}
          subtitle={
            isSavedOnly
              ? t('place.noSavedMatch', { query: trimmedQuery })
              : t('place.noPlacesMatch', { query: trimmedQuery })
          }
          actionLabel={isSavedOnly ? t('place.searchAllPlaces') : undefined}
          onAction={isSavedOnly ? onShowAll : undefined}
        />
      </AnimatedView>
    );
  }

  if (!isLoading && results.length === 0 && isSavedOnly) {
    return (
      <AnimatedView layout={resultsLayout} className="flex-1 justify-center pb-14 pt-6">
        <EmptyState
          illustration="addresses"
          compact
          title={t('place.noSavedYet')}
          subtitle={t('place.tapHeartToSave')}
        />
      </AnimatedView>
    );
  }

  if (!isLoading && results.length === 0) {
    return null;
  }

  return (
    <AnimatedView layout={resultsLayout} className="mx-1">
      {isLoading && results.length === 0 ? (
        // Shimmer rows shaped like results, so the list doesn't jump when they arrive.
        <AppView className="px-3 py-1">
          {[0, 1, 2].map((row) => (
            <AppView key={row} row className="items-center py-3.5">
              <AppView center className="mr-3 w-14">
                <Skeleton className="size-9 rounded-full" />
              </AppView>
              <AppView className="flex-1 gap-2">
                <Skeleton className="h-4 w-3/5 rounded-md" />
                <Skeleton className="h-3 w-4/5 rounded-md" />
              </AppView>
            </AppView>
          ))}
        </AppView>
      ) : null}

      {results.map((item, index) => (
        <AnimatedView
          key={item.id}
          entering={index < 8 ? fadeEnter(staggerDelay(index, 20, 100)) : undefined}
        >
          <LocationListItem
            item={item}
            isSelected={currentLabel === item.name}
            distanceKm={
              distanceFrom && item.location ? distanceKm(distanceFrom, item.location) : null
            }
            onPress={onSelect}
            onToggleFavorite={onToggleFavorite}
          />
          {index < results.length - 1 ? <Divider insetClassName="ml-[80px] mr-3" /> : null}
        </AnimatedView>
      ))}
    </AnimatedView>
  );
}

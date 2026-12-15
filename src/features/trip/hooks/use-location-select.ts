import { useState } from 'react';

import { distanceKm } from '@/utils/geo';
import { useTranslation } from '@/lib/i18n';
import { useRouter } from '@/services/navigation';
import { draftStops, useAuthStore, useTripStore } from '@/store';

import { type QuickAction } from '../components/search-quick-actions';
import { useAddressSearch } from './use-address-search';
import { useAutoFillCurrentPickup } from './use-auto-fill-current-pickup';
import { useFavoriteAddressToggle } from './use-favorite-address-toggle';
import { usePlaceSelection, type PickedPlace } from './use-place-selection';

const SAME_PLACE_AS_PICKUP_KM = 0.1;

export interface UseLocationSelectOptions {
  isPickupMode: boolean;
  stopIndex?: number;
  returnTo?: 'home' | 'add-stops';
  onPicked: (place: PickedPlace) => void;
  onPickOnMap: () => void;
}

/** State for the address list sheet on the map page (search, saved places, quick actions). */
export function useLocationSelect({
  isPickupMode,
  stopIndex,
  returnTo,
  onPicked,
  onPickOnMap,
}: UseLocationSelectOptions) {
  const router = useRouter();
  const { t } = useTranslation();

  const draft = useTripStore((s) => s.draft);
  const user = useAuthStore((s) => s.user);
  const swapPickupAndDrop = useTripStore((s) => s.swapPickupAndDrop);

  const currentLabel =
    stopIndex !== undefined
      ? (draftStops(draft)[stopIndex]?.label ?? '')
      : isPickupMode
        ? draft.pickupLabel
        : draft.dropLabel;

  const [query, setQuery] = useState(isPickupMode ? '' : currentLabel);
  const [isSavedOnly, setIsSavedOnly] = useState(false);

  const isCurrentLocationUnserved = useAutoFillCurrentPickup(isPickupMode);
  const handleToggleFavorite = useFavoriteAddressToggle();
  const selection = usePlaceSelection({
    isPickupMode,
    returnTo,
    stopIndex,
    onSelectQuery: setQuery,
    onPicked,
    onPickOnMap,
  });
  const search = useAddressSearch(query, isSavedOnly, draft.pickupRegion);

  const quickActions: QuickAction[] = [
    ...(isPickupMode && stopIndex === undefined
      ? [
          {
            key: 'current',
            icon: 'location.north.fill' as const,
            title: t('place.useCurrentLocation'),
            chipTitle: t('place.currentLocationShort'),
            subtitle: t('place.currentLocationHint'),
            onPress: selection.useCurrentLocation,
            isBusy: selection.isLocating,
            highlight: true,
          },
        ]
      : []),
    {
      key: 'map',
      icon: 'mappin' as const,
      title: t('place.selectOnMap'),
      chipTitle: t('place.onMapShort'),
      subtitle: t('place.moveMapUnderPin'),
      onPress: selection.openOnMap,
    },
    ...(isPickupMode
      ? []
      : [
          {
            key: 'saved',
            icon: (isSavedOnly ? 'heart.fill' : 'heart') as 'heart' | 'heart.fill',
            title: t('savedAddresses.title'),
            chipTitle: t('account.saved'),
            subtitle: isSavedOnly ? t('place.showingSavedTapAll') : t('place.savedPlacesHint'),
            onPress: () => setIsSavedOnly((prev) => !prev),
            isActive: isSavedOnly,
          },
        ]),
  ];

  const { trimmedQuery, isSearching, showNoResults, isLoading } = search;

  const results =
    isPickupMode || trimmedQuery || !draft.pickupRegion
      ? search.results
      : search.results.filter(
          (item) =>
            !item.location ||
            !draft.pickupRegion ||
            distanceKm(draft.pickupRegion, item.location) > SAME_PLACE_AS_PICKUP_KM,
        );

  const handleSwap =
    stopIndex === undefined && !isPickupMode && draft.pickupLabel && draft.dropLabel
      ? () => {
          const oldPickup = draft.pickupLabel;
          swapPickupAndDrop();
          setQuery(oldPickup);
        }
      : undefined;

  const heading =
    stopIndex !== undefined
      ? { title: t('place.stopN', { n: stopIndex + 1 }), subtitle: t('place.whereDrop') }
      : isPickupMode
        ? { title: t('place.pickupLocation'), subtitle: t('place.wherePickup') }
        : { title: t('place.dropLocation'), subtitle: t('place.whereDrop') };

  return {
    draft,
    isPickupMode,
    stopIndex,
    currentLabel,
    query,
    setQuery,
    isResolving: selection.isResolving,
    isSavedOnly,
    showAllPlaces: () => setIsSavedOnly(false),
    isCurrentLocationUnserved,
    trimmedQuery,
    isSearching,
    showNoResults,
    isLoading,
    results,
    quickActions,
    heading,
    pickupContactName: draft.pickupDetails?.contactName || user?.name || '',
    pickupContactPhone: draft.pickupDetails?.contactPhone || user?.phone || '',
    openPickupSearch: selection.openPickupSearch,
    openOnMap: selection.openOnMap,
    handleToggleFavorite,
    handleSelect: selection.handleSelect,
    handleSwap,
    openAddStops: stopIndex === undefined ? () => router.push('/add-stops') : undefined,
  };
}

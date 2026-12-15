import { useEffect, useRef } from 'react';

import { BackHandler } from '@/services/native/native';
import { useTranslation } from '@/lib/i18n';
import { draftStops } from '@/store';

import type { PickerStep } from './use-select-location-map';
import { useLocationSelect } from './use-location-select';
import type { PickedPlace } from './use-place-selection';

interface UseMapListSheetOptions {
  startedInSearch: boolean;
  step: PickerStep;
  isPickup: boolean;
  stopIndex?: number;
  returnTo?: 'home' | 'add-stops';
  onPicked: (place: PickedPlace) => void;
  onPickOnMap: () => void;
  onBack: () => void;
}

/**
 * The address list sheet on the map page: its search state, the stop placeholder, and Android
 * back, which returns from the pin or details step to the list instead of leaving the page.
 */
export function useMapListSheet({
  startedInSearch,
  step,
  isPickup,
  stopIndex,
  returnTo,
  onPicked,
  onPickOnMap,
  onBack,
}: UseMapListSheetOptions) {
  const { t } = useTranslation();
  const state = useLocationSelect({
    isPickupMode: isPickup,
    stopIndex,
    returnTo,
    onPicked,
    onPickOnMap,
  });

  const onBackRef = useRef(onBack);
  useEffect(() => {
    onBackRef.current = onBack;
  });
  const handlesBack = startedInSearch && step !== 'search';
  useEffect(() => {
    if (!handlesBack) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBackRef.current();
      return true;
    });
    return () => sub.remove();
  }, [handlesBack]);

  const stopCount = draftStops(state.draft).length;
  const dropPlaceholder =
    stopIndex !== undefined
      ? stopIndex === stopCount - 1
        ? t('place.whereFinalDest')
        : t('place.whereStopN', { n: stopIndex + 1 })
      : undefined;

  return { state, dropPlaceholder };
}

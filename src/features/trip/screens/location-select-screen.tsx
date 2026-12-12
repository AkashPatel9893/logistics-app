import {
  AppKeyboardAvoidingView,
  FocusAwareStatusBar,
  useAppSafeAreaInsets,
} from '@/components/layout';
import { AppView } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { goBack, useLocalSearchParams, useRouter } from '@/services/navigation';
import { mapPickerHref, parseLocationSearchParams } from '@/services/navigation/map-picker-route';
import { draftStops } from '@/store';

import { LocationSearchBody, LocationSearchHeader } from '../components/location-search-list';
import { useLocationSelect } from '../hooks/use-location-select';

/**
 * The address list as its own page, like before the 5 December map sheet: back and a centred
 * title ("Drop location"), the route box, quick chips, saved / recent / searched places and "Set
 * location on map". Picking a place, or choosing to set it on the map, swaps this page for the
 * map page (pin, then the contact details), so finishing there never lands back on the list.
 */
export function LocationSelectScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useAppSafeAreaInsets();
  const { kind, stopIndex, returnTo } = parseLocationSearchParams(useLocalSearchParams());
  const isPickupMode = kind === 'pickup' && stopIndex === undefined;

  const state = useLocationSelect({
    isPickupMode,
    stopIndex,
    returnTo,
    onPicked: (place) =>
      router.replace(
        mapPickerHref({
          mode: 'confirm',
          kind: isPickupMode ? 'pickup' : 'drop',
          addressId: place.addressId,
          region: place.region,
          stopIndex,
          returnTo,
        }),
      ),
    onPickOnMap: () =>
      router.replace(
        isPickupMode
          ? mapPickerHref({ mode: 'confirm', kind: 'pickup', returnTo })
          : mapPickerHref({ mode: 'pin', stopIndex }),
      ),
  });

  const stopCount = draftStops(state.draft).length;
  const dropPlaceholder =
    stopIndex !== undefined
      ? stopIndex === stopCount - 1
        ? t('place.whereFinalDest')
        : t('place.whereStopN', { n: stopIndex + 1 })
      : undefined;

  return (
    <AppView className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <FocusAwareStatusBar />
      <AppView className="min-h-14">
        <LocationSearchHeader title={state.heading.title} onBack={() => goBack(router)} />
      </AppView>
      <AppKeyboardAvoidingView className="flex-1" keyboardVerticalOffset={-insets.bottom}>
        <LocationSearchBody
          state={state}
          bottomInset={insets.bottom}
          dropPlaceholder={dropPlaceholder}
        />
      </AppKeyboardAvoidingView>
    </AppView>
  );
}

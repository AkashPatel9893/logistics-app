import { getSelectedLanguage, translate } from '@/lib/i18n';
import type { PickerStep } from './hooks/use-select-location-map';
import type { MapPickerMode } from '@/services/navigation/map-picker-route';

/** Words on the map page's pin, search bar and sheet header for the current step. */
export function resolveSheetCopy(
  step: PickerStep,
  mode: MapPickerMode['mode'],
  isPickup: boolean,
  stopIndex?: number,
) {
  const lang = getSelectedLanguage();
  const tr = (key: Parameters<typeof translate>[1], params?: Parameters<typeof translate>[2]) =>
    translate(lang, key, params);

  const pinLabel =
    step === 'pin' || mode === 'edit'
      ? tr('place.setPinHere')
      : isPickup
        ? tr('place.pinPickupCallout')
        : stopIndex !== undefined
          ? tr('place.pinStopCallout', { n: stopIndex + 1 })
          : tr('place.pinDropCallout');

  const searchPlaceholder =
    mode === 'edit'
      ? tr('place.searchPlace')
      : isPickup
        ? tr('place.searchPickup')
        : stopIndex !== undefined
          ? tr('place.searchStopN', { n: stopIndex + 1 })
          : tr('place.searchDrop');

  const expandedHeader =
    step === 'pin'
      ? { title: tr('place.setExactSpot'), subtitle: tr('place.moveMapUnderPin') }
      : mode === 'edit'
        ? { title: tr('place.editSavedAddress'), subtitle: tr('place.editSavedSubtitle') }
        : {
            title:
              stopIndex !== undefined
                ? tr('place.stopDetails', { n: stopIndex + 1 })
                : isPickup
                  ? tr('place.pickupDetails')
                  : tr('place.dropDetails'),
            subtitle: isPickup ? tr('place.whoHandsOver') : tr('place.whoReceives'),
          };

  const collapsedSubtitle = (isConfirming: boolean) =>
    mode === 'edit'
      ? tr('place.tapEditDetails')
      : step !== 'pin'
        ? tr('place.tapAddDetails')
        : isConfirming
          ? tr('place.checkingSpot')
          : tr('place.tapConfirmSpot');

  return {
    pinLabel,
    searchPlaceholder,
    expandedHeader,
    findingAddress: tr('place.findingAddress'),
    moveMapAdjustPin: tr('place.moveMapAdjustPin'),
    collapsedSubtitle,
  };
}

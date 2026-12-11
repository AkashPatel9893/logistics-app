import type { PickerStep } from './hooks/use-select-location-map';
import type { MapPickerMode } from '@/services/navigation/map-picker-route';

/** Words on the map page's pin, search bar and sheet header for the current step. */
export function resolveSheetCopy(
  step: PickerStep,
  mode: MapPickerMode['mode'],
  isPickup: boolean,
  stopIndex?: number,
) {
  const pinLabel =
    step === 'pin' || mode === 'edit'
      ? 'Set pin here'
      : isPickup
        ? 'Your goods will be picked up here'
        : stopIndex !== undefined
          ? `Stop ${stopIndex + 1} goods will be dropped here`
          : 'Your goods will be dropped here';

  const searchPlaceholder =
    mode === 'edit'
      ? 'Search a place'
      : isPickup
        ? 'Search pickup location'
        : stopIndex !== undefined
          ? `Search stop ${stopIndex + 1} location`
          : 'Search drop location';

  const expandedHeader =
    step === 'pin'
      ? { title: 'Set the exact spot', subtitle: 'Move the map under the pin' }
      : mode === 'edit'
        ? { title: 'Edit saved address', subtitle: 'Move the map or update details below' }
        : {
            title:
              stopIndex !== undefined
                ? `Stop ${stopIndex + 1} details`
                : isPickup
                  ? 'Pickup details'
                  : 'Drop details',
            subtitle: isPickup ? 'Who hands over the goods' : 'Who receives the goods',
          };

  return { pinLabel, searchPlaceholder, expandedHeader };
}

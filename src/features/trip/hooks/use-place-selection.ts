import { useState } from 'react';

import { getErrorMessage } from '@/utils/error';
import { Alert } from '@/services/native/native';
import { useRouter } from '@/services/navigation';
import { useTripStore } from '@/store';

import {
  getCurrentPosition,
  getLastKnownPosition,
  resolvePlaceCoordinates,
  reverseGeocodePlace,
} from '@/services/location/geocoding';
import { requestLocationAccess } from '@/services/location/location-access';
import { locationSearchHref } from '@/services/navigation/map-picker-route';
import type { DisplayAddress } from '../recent-addresses';
import { alertNotServiceable, isServiceable } from '@/services/location/serviceability';

export interface PickedPlace {
  region: NonNullable<DisplayAddress['location']>;
  label: string;
  address: string;
  /** Set when the place is one of the user's saved addresses (prefills its contact). */
  addressId?: string;
}

interface UsePlaceSelectionOptions {
  isPickupMode: boolean;
  returnTo?: 'home' | 'add-stops';
  stopIndex?: number;
  onSelectQuery: (name: string) => void;
  /** A place was chosen from the list (already checked and written to the draft). */
  onPicked: (place: PickedPlace) => void;
  /** "On map" / "Set location on map": place the pin by moving the map. */
  onPickOnMap: () => void;
}

export function usePlaceSelection({
  isPickupMode,
  returnTo,
  stopIndex,
  onSelectQuery,
  onPicked,
  onPickOnMap,
}: UsePlaceSelectionOptions) {
  const router = useRouter();
  const [isResolving, setIsResolving] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  // From a drop or stop list, the pickup row opens the pickup list on its own map page.
  const openPickupSearch = () => {
    router.push(locationSearchHref({ kind: 'pickup', returnTo }));
  };

  const applySelectionToDraft = (
    item: DisplayAddress,
    region: NonNullable<DisplayAddress['location']>,
  ) => {
    const trip = useTripStore.getState();
    const street = item.isSaved ? item.street : undefined;
    const details =
      item.contactName && item.contactPhone
        ? { contactName: item.contactName, contactPhone: item.contactPhone, houseNumber: '' }
        : null;

    if (stopIndex !== undefined) {
      trip.setStopLocation(stopIndex, item.name, region, item.address, street);
      if (details) trip.setStopDetails(stopIndex, details);
      return;
    }
    if (isPickupMode) {
      trip.setPickup(item.name, region, item.address, street);
      if (details) trip.setPickupDetails(details);
      return;
    }
    trip.setDrop(item.name, region, item.address, street);
    if (details) trip.setDropDetails(details);
  };

  const handleSelect = async (item: DisplayAddress) => {
    if (isResolving) return;
    setIsResolving(true);
    try {
      const region = await resolvePlaceCoordinates(item);
      if (region && !(await isServiceable(region))) {
        alertNotServiceable(stopIndex !== undefined ? 'stop' : isPickupMode ? 'pickup' : 'drop');
        return;
      }
      if (!region) {
        Alert.alert(
          'Location not found',
          `We couldn't find "${item.name}" on the map. Try a nearby landmark or pick it on the map.`,
        );
        return;
      }

      onSelectQuery(item.name);
      applySelectionToDraft(item, region);

      onPicked({
        region,
        label: item.name,
        address: item.address,
        addressId: item.isSaved ? item.id : undefined,
      });
    } catch (error) {
      Alert.alert('Could not select address', getErrorMessage(error));
    } finally {
      setIsResolving(false);
    }
  };

  const useCurrentLocation = async () => {
    if (isLocating) return;
    setIsLocating(true);
    try {
      const access = await requestLocationAccess({ explain: true });
      if (access !== 'granted') return;
      const position = (await getLastKnownPosition()) ?? (await getCurrentPosition());
      if (!position) {
        Alert.alert('Location unavailable', 'Unable to get your current location.');
        return;
      }
      if (!(await isServiceable(position))) {
        alertNotServiceable(isPickupMode ? 'pickup' : 'drop');
        return;
      }
      const place = await reverseGeocodePlace(position, 'Current location');
      await handleSelect({
        id: 'current-location',
        name: place.label,
        address: place.address,
        iconType: 'search',
        isFavorite: false,
        location: position,
        isSaved: false,
        contactName: null,
      });
    } finally {
      setIsLocating(false);
    }
  };

  return {
    isResolving,
    isLocating,
    handleSelect,
    useCurrentLocation,
    openPickupSearch,
    openOnMap: onPickOnMap,
  };
}

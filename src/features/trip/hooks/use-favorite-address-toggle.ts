import { useState } from 'react';

import { getErrorMessage } from '@/utils/error';
import { Alert } from '@/services/native/native';
import { useSaveAddress, useToggleFavoriteAddress } from '@/features/trip/api/use-address-queries';

import { resolvePlaceCoordinates } from '@/services/location/geocoding';
import { updateLocalRecentFavorite, type DisplayAddress } from '../recent-addresses';

export function useFavoriteAddressToggle() {
  const saveAddress = useSaveAddress();
  const toggleFavorite = useToggleFavoriteAddress();
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleToggleFavorite = async (item: DisplayAddress) => {
    if (busyId === item.id) return;
    setBusyId(item.id);
    try {
      if (item.isSaved && !item.id.startsWith('recent:')) {
        const nextFavorite = !item.isFavorite;
        updateLocalRecentFavorite(item.id, nextFavorite);
        try {
          await toggleFavorite.mutateAsync({ id: item.id, isFavorite: nextFavorite });
        } catch (error) {
          updateLocalRecentFavorite(item.id, item.isFavorite);
          Alert.alert(
            nextFavorite ? 'Could not favorite address' : 'Could not remove from favorites',
            getErrorMessage(error),
          );
        }
        return;
      }

      const location = item.location ?? (await resolvePlaceCoordinates(item));
      if (!location) {
        Alert.alert('Could not save address', 'We could not locate this place to save it.');
        return;
      }

      updateLocalRecentFavorite(item.id, true);
      try {
        const saved = await saveAddress.mutateAsync({
          name: item.name,
          address: item.address,
          location,
          isFavorite: true,
          contact:
            item.contactName && item.contactPhone
              ? { name: item.contactName, phone: item.contactPhone }
              : undefined,
        });
        updateLocalRecentFavorite(saved.id, true);
      } catch (error) {
        updateLocalRecentFavorite(item.id, false);
        Alert.alert('Could not save address', getErrorMessage(error));
      }
    } finally {
      setBusyId(null);
    }
  };

  return handleToggleFavorite;
}

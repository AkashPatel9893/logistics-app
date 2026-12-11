import { getErrorMessage } from '@/utils/error';
import type { SavedAddress } from '@/types/api-models';
import { Alert } from '@/services/native/native';
import { useDeleteAddress, useSavedAddresses } from '@/features/trip';

export function useSavedAddressesList() {
  const addressesQuery = useSavedAddresses();
  const deleteAddress = useDeleteAddress();

  const addresses = (addressesQuery.data ?? [])
    .filter((a) => a.label !== 'recent')
    .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite));

  const confirmDelete = (address: SavedAddress) => {
    Alert.alert('Delete this address?', `${address.name} will be removed from your saved places.`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          deleteAddress.mutate(address.id, {
            onError: (error) => Alert.alert('Could not delete', getErrorMessage(error)),
          }),
      },
    ]);
  };

  return {
    addresses,
    isPending: addressesQuery.isPending,
    isError: addressesQuery.isError,
    errorMessage: addressesQuery.isError ? getErrorMessage(addressesQuery.error) : null,
    refetch: addressesQuery.refetch,
    confirmDelete,
  };
}

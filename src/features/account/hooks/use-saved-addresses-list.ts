import { getErrorMessage } from '@/utils/error';
import type { SavedAddress } from '@/types/api-models';
import { getSelectedLanguage, translate } from '@/lib/i18n';
import { Alert } from '@/services/native/native';
import { useDeleteAddress, useSavedAddresses } from '@/features/trip';

export function useSavedAddressesList() {
  const addressesQuery = useSavedAddresses();
  const deleteAddress = useDeleteAddress();

  const addresses = (addressesQuery.data ?? [])
    .filter((a) => a.label !== 'recent')
    .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite));

  const confirmDelete = (address: SavedAddress) => {
    const lang = getSelectedLanguage();
    Alert.alert(
      translate(lang, 'savedAddresses.deleteTitle'),
      translate(lang, 'savedAddresses.deleteBody', { name: address.name }),
      [
        { text: translate(lang, 'common.keep'), style: 'cancel' },
        {
          text: translate(lang, 'common.delete'),
          style: 'destructive',
          onPress: () =>
            deleteAddress.mutate(address.id, {
              onError: (error) =>
                Alert.alert(
                  translate(lang, 'savedAddresses.deleteErrorTitle'),
                  getErrorMessage(error),
                ),
            }),
        },
      ],
    );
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

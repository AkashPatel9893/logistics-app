import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { GeoPoint, SavedAddress, SavedContact } from '@/types/api-models';
import {
  placesApi,
  type CreateSavedContactInput,
  type SaveAddressInput,
  type UpdateAddressInput,
} from '@/services/api/places';

import { queryKeys } from '@/constants/query-keys';

const MIN_PLACE_QUERY_LENGTH = 2;
const MAX_PLACE_QUERY_LENGTH = 120;
const CONTACTS_STALE_MS = 1000 * 60 * 5;

export function useSavedAddresses() {
  return useQuery({
    queryKey: queryKeys.addresses,
    queryFn: ({ signal }) => placesApi.listAddresses(signal),
  });
}

export function useSavedContacts() {
  return useQuery({
    queryKey: queryKeys.savedContacts,
    queryFn: ({ signal }) => placesApi.listContacts(signal),
    staleTime: CONTACTS_STALE_MS,
  });
}

export function useCreateSavedContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateSavedContactInput) => placesApi.createContact(input),
    onSuccess: (contact) => {
      queryClient.setQueryData<SavedContact[]>(queryKeys.savedContacts, (list) =>
        list ? [contact, ...list.filter((c) => c.id !== contact.id)] : [contact],
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.savedContacts });
    },
  });
}

function useAddressMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<SavedAddress>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (address) => {
      queryClient.setQueryData<SavedAddress[]>(queryKeys.addresses, (list) =>
        list ? [address, ...list.filter((a) => a.id !== address.id)] : [address],
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
    },
  });
}

export function useSaveAddress() {
  return useAddressMutation((input: SaveAddressInput) => placesApi.saveAddress(input));
}

export function useUpdateAddress() {
  return useAddressMutation(({ id, ...input }: { id: string } & UpdateAddressInput) =>
    placesApi.updateAddress(id, input),
  );
}

export function useSaveAddressContact() {
  return useAddressMutation(
    ({ id, ...contact }: { id: string; name: string; phone: string; houseNumber: string }) =>
      placesApi.saveContact(id, contact),
  );
}

export function useToggleFavoriteAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isFavorite }: { id: string; isFavorite: boolean }) =>
      placesApi.toggleFavorite(id, isFavorite),
    onMutate: async ({ id, isFavorite }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.addresses });
      const previous = queryClient.getQueryData<SavedAddress[]>(queryKeys.addresses);
      queryClient.setQueryData<SavedAddress[]>(queryKeys.addresses, (list) =>
        list?.map((a) => (a.id === id ? { ...a, isFavorite } : a)),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(queryKeys.addresses, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.addresses }),
  });
}

export function usePlaceSearch(query: string, near?: GeoPoint | null) {
  const q = query.trim().slice(0, MAX_PLACE_QUERY_LENGTH);
  return useQuery({
    queryKey: [...queryKeys.placeSearch(q), near?.latitude.toFixed(2), near?.longitude.toFixed(2)],
    queryFn: ({ signal }) => placesApi.search(q, signal, near),
    enabled: q.length >= MIN_PLACE_QUERY_LENGTH,
    staleTime: 1000 * 60 * 10,
  });
}

export function useDeleteAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => placesApi.deleteAddress(id),
    onSuccess: (_result, id) => {
      queryClient.setQueryData<SavedAddress[]>(queryKeys.addresses, (list) =>
        list?.filter((a) => a.id !== id),
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
    },
  });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { getSelectedLanguage, translate } from '@/lib/i18n';
import { Alert } from '@/services/native/native';
import { getErrorMessage } from '@/utils/error';

import { preferencesApi, type CustomerPreferences } from './preferences-api';

export function useCustomerPreferences() {
  return useQuery({
    queryKey: queryKeys.preferences,
    queryFn: ({ signal }) => preferencesApi.get(signal),
  });
}

export function useUpdateCustomerPreferences() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (next: CustomerPreferences) => preferencesApi.update(next),
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.preferences });
      const previous = queryClient.getQueryData<CustomerPreferences>(queryKeys.preferences);
      queryClient.setQueryData<CustomerPreferences>(queryKeys.preferences, next);
      return { previous };
    },
    onError: (err, _next, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.preferences, context.previous);
      }
      Alert.alert(
        translate(getSelectedLanguage(), 'settings.preferencesUpdateError'),
        getErrorMessage(err),
      );
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.preferences, saved);
    },
  });
}

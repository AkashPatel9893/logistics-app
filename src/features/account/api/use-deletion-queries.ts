import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';

import { deletionApi, type ScheduleDeletionInput } from './deletion-api';

export function useDeletionStatus() {
  return useQuery({
    queryKey: queryKeys.deletionStatus,
    queryFn: ({ signal }) => deletionApi.getStatus(signal),
    staleTime: 0,
    gcTime: 0,
  });
}

export function useRequestDeletionOtp() {
  return useMutation({
    mutationFn: () => deletionApi.requestOtp(),
  });
}

export function useScheduleDeletion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ScheduleDeletionInput) => deletionApi.schedule(input),
    onSuccess: (status) => {
      queryClient.setQueryData(queryKeys.deletionStatus, status);
    },
  });
}

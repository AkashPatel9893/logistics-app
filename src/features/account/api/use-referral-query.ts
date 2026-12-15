import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';

import { referralApi } from './referral-api';

export function useReferral() {
  return useQuery({
    queryKey: queryKeys.referral,
    queryFn: ({ signal }) => referralApi.get(signal),
  });
}

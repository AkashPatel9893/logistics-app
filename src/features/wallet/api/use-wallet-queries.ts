import { useQuery } from '@tanstack/react-query';

import { walletApi } from '@/features/wallet/api/wallet-api';

import { queryKeys } from '@/constants/query-keys';

export function useWallet(enabled = true) {
  return useQuery({
    queryKey: queryKeys.wallet,
    queryFn: ({ signal }) => walletApi.get(signal),
    enabled,
  });
}

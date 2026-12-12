import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { walletApi } from '@/features/wallet/api/wallet-api';

export function useWallet(enabled = true) {
  return useQuery({
    queryKey: queryKeys.wallet,
    queryFn: ({ signal }) => walletApi.get(signal),
    enabled,
  });
}

/** Balance-only query (`GET /wallet`) for screens that don't render the transaction ledger. */
export function useWalletBalance(enabled = true) {
  return useQuery({
    queryKey: queryKeys.walletBalance,
    queryFn: ({ signal }) => walletApi.getBalance(signal),
    enabled,
  });
}

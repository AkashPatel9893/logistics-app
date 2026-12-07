import { useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';

import { paymentsApi } from './payments-api';

export function useCheckoutOptions() {
  return useQuery({
    queryKey: queryKeys.checkoutOptions,
    queryFn: ({ signal }) => paymentsApi.options(signal),
    staleTime: 10 * 60_000,
  });
}

const POLL_MS = 3_000;

/** Polls one payment until it is paid or failed (the status screen stops polling at its timeout). */
export function usePaymentRecord(paymentId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.payment(paymentId),
    queryFn: ({ signal }) => paymentsApi.get(paymentId, signal),
    enabled: enabled && paymentId.length > 0,
    refetchInterval: (query) => (query.state.data?.state === 'open' ? POLL_MS : false),
  });
}

/** After a payment settles, the order, the orders list and the wallet show stale amounts. */
export function useRefreshAfterPayment() {
  const queryClient = useQueryClient();
  return (orderId: string | null) => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.wallet });
    void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    if (orderId) void queryClient.invalidateQueries({ queryKey: queryKeys.order(orderId) });
  };
}

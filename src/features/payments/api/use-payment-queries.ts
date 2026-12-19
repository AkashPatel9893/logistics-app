import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';

import { paymentsApi } from './payments-api';

/** Matches backend `Cache-Control: private, max-age=300` on `GET /payments/easebuzz/options`. */
const OPTIONS_STALE_MS = 5 * 60_000;

export function useCheckoutOptions(enabled = true) {
  return useQuery({
    queryKey: queryKeys.checkoutOptions,
    queryFn: ({ signal }) => paymentsApi.options(signal),
    staleTime: OPTIONS_STALE_MS,
    enabled,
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

/** Retries a `FAILED` payment via `POST /payments/{payment_id}/retry`. */
export function useRetryPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (paymentId: string) => paymentsApi.retry(paymentId),
    onSuccess: (payment) => {
      queryClient.setQueryData(queryKeys.payment(payment.id), payment);
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      if (payment.orderId) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.order(payment.orderId) });
      }
    },
  });
}

/** After a payment settles, the order, the orders list and the wallet show stale amounts. */
export function useRefreshAfterPayment() {
  const queryClient = useQueryClient();
  return useCallback(
    (orderId: string | null) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.wallet });
      void queryClient.invalidateQueries({ queryKey: queryKeys.walletBalance });
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      void queryClient.invalidateQueries({ queryKey: queryKeys.orderPages });
      void queryClient.invalidateQueries({ queryKey: ['orders', 'payment-preview'] });
      if (orderId) void queryClient.invalidateQueries({ queryKey: queryKeys.order(orderId) });
    },
    [queryClient],
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { useOnAppForeground } from '@/hooks/use-app-state';
import { useNow } from '@/hooks/use-now';
import { getErrorMessage } from '@/utils/error';

import { paymentsApi } from '../api/payments-api';
import { usePaymentRecord, useRefreshAfterPayment } from '../api/use-payment-queries';
import type { PaymentState } from '../payment-types';

export type StatusPhase = 'waiting' | 'paid' | 'failed' | 'timeout' | 'error';

const GIVE_UP_MS = 5 * 60_000;

/**
 * Asks the server for the payment's outcome: one sync on arrival and each time the app comes back
 * from the UPI app or bank while open, writing the synced record directly into React Query cache,
 * then polling until it is paid, failed or five minutes have passed.
 */
export function usePaymentStatus(paymentId: string, orderId: string | null) {
  const queryClient = useQueryClient();
  const [startedAt] = useState(() => Date.now());
  const [timedOut, setTimedOut] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const record = usePaymentRecord(paymentId, !timedOut);
  const refreshAfterPayment = useRefreshAfterPayment();
  const refreshed = useRef(false);
  const syncInFlight = useRef(false);
  const stateRef = useRef<PaymentState | undefined>(undefined);

  const state = record.data?.state;
  const isSettled = state === 'paid' || state === 'failed';
  const now = useNow(1_000, !isSettled && !timedOut);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (isSettled) return;
    const remaining = Math.max(0, startedAt + GIVE_UP_MS - Date.now());
    const id = setTimeout(() => setTimedOut(true), remaining);
    return () => clearTimeout(id);
  }, [isSettled, startedAt]);

  const runSync = useCallback(
    (force: boolean) => {
      if (!paymentId || syncInFlight.current) return;
      if (!force && stateRef.current && stateRef.current !== 'open') return;
      syncInFlight.current = true;
      setIsSyncing(true);
      paymentsApi
        .sync(paymentId)
        .then((synced) => {
          setSyncError(null);
          queryClient.setQueryData(queryKeys.payment(paymentId), synced);
        })
        .catch((e: unknown) => {
          setSyncError(getErrorMessage(e));
        })
        .finally(() => {
          syncInFlight.current = false;
          setIsSyncing(false);
        });
    },
    [paymentId, queryClient],
  );

  useEffect(() => {
    refreshed.current = false;
    runSync(false);
  }, [runSync]);

  // Decoupled from `useNow(1_000)`: subscribes once per paymentId and strictly gates on `state === 'open'`.
  const handleForeground = useCallback(() => {
    if (stateRef.current === 'open') {
      runSync(false);
    }
  }, [runSync]);

  useOnAppForeground(handleForeground);

  const effectiveOrderId = orderId || record.data?.orderId || null;
  useEffect(() => {
    if (state && state !== 'open' && !refreshed.current) {
      refreshed.current = true;
      refreshAfterPayment(effectiveOrderId);
    }
  }, [state, effectiveOrderId, refreshAfterPayment]);

  const checkAgain = useCallback(() => {
    runSync(true);
  }, [runSync]);

  const phase: StatusPhase =
    state === 'paid'
      ? 'paid'
      : state === 'failed'
        ? 'failed'
        : timedOut
          ? 'timeout'
          : record.isError && !record.data
            ? 'error'
            : 'waiting';

  return {
    phase,
    payment: record.data ?? null,
    now,
    isSyncing,
    syncError,
    errorMessage: syncError ?? (record.error ? getErrorMessage(record.error) : null),
    checkAgain,
  };
}

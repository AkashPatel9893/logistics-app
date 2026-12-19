import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { useOnAppForeground } from '@/hooks/use-app-state';
import { useNow } from '@/hooks/use-now';
import { getErrorMessage } from '@/utils/error';

import { paymentsApi } from '../api/payments-api';
import { usePaymentRecord, useRefreshAfterPayment } from '../api/use-payment-queries';
import type { PaymentState } from '../payment-types';

export type StatusPhase = 'waiting' | 'paid' | 'switched_to_cash' | 'failed' | 'timeout' | 'error';

const GIVE_UP_MS = 5 * 60_000;
const PENDING_SYNC_INTERVAL_MS = 3_000;
const PENDING_SYNC_DURATION_MS = 30_000;

/**
 * Asks the server for the payment's outcome: one sync on arrival and each time the app comes back
 * from the UPI app or bank while open, writing the synced record directly into React Query cache,
 * then polling until it is paid, switched to cash, failed, or timed out.
 * When `pendingSync` is true (after 503 PAYMENT_START_PENDING), actively calls `POST /sync` every
 * 3 s for ~30 s until settled.
 */
export function usePaymentStatus(
  paymentId: string,
  orderId: string | null,
  options?: { pendingSync?: boolean; switchedToCash?: boolean },
) {
  const pendingSync = options?.pendingSync === true;
  const initialSwitchedToCash = options?.switchedToCash === true;
  const queryClient = useQueryClient();
  const [startedAt] = useState(() => Date.now());
  const [timedOut, setTimedOut] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const record = usePaymentRecord(paymentId, !timedOut && !initialSwitchedToCash);
  const refreshAfterPayment = useRefreshAfterPayment();
  const refreshed = useRef(false);
  const syncInFlight = useRef(false);
  const stateRef = useRef<PaymentState | undefined>(undefined);

  const state = initialSwitchedToCash ? 'switched_to_cash' : record.data?.state;
  const isSettled = state === 'paid' || state === 'failed' || state === 'switched_to_cash';
  const now = useNow(1_000, !isSettled && !timedOut);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (isSettled) return;
    const limitMs = pendingSync ? PENDING_SYNC_DURATION_MS : GIVE_UP_MS;
    const remaining = Math.max(0, startedAt + limitMs - Date.now());
    const id = setTimeout(() => setTimedOut(true), remaining);
    return () => clearTimeout(id);
  }, [isSettled, pendingSync, startedAt]);

  const runSync = useCallback(
    (force: boolean) => {
      if (!paymentId || initialSwitchedToCash || syncInFlight.current) return;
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
    [initialSwitchedToCash, paymentId, queryClient],
  );

  useEffect(() => {
    refreshed.current = false;
    runSync(false);
  }, [runSync]);

  // After 503 PAYMENT_START_PENDING, actively sync every 3 s until settled or ~30 s elapses.
  useEffect(() => {
    if (!pendingSync || !paymentId || isSettled || timedOut) return;
    const interval = setInterval(() => {
      if (Date.now() - startedAt >= PENDING_SYNC_DURATION_MS) return;
      runSync(false);
    }, PENDING_SYNC_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [isSettled, paymentId, pendingSync, runSync, startedAt, timedOut]);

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
    setTimedOut(false);
    runSync(true);
  }, [runSync]);

  const phase: StatusPhase =
    state === 'paid'
      ? 'paid'
      : state === 'switched_to_cash'
        ? 'switched_to_cash'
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

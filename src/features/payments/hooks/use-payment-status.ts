import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { useOnAppForeground } from '@/hooks/use-app-state';
import { useNow } from '@/hooks/use-now';
import { ApiError, getErrorMessage } from '@/utils/error';

import { paymentsApi } from '../api/payments-api';
import { usePaymentRecord, useRefreshAfterPayment } from '../api/use-payment-queries';
import type { PaymentState } from '../payment-types';
import { clearPendingTopup } from '../pending-topup';

export type StatusPhase = 'waiting' | 'paid' | 'switched_to_cash' | 'failed' | 'timeout' | 'error';
export type PaymentStatusMode = 'intent' | 'collect' | 'verify';

const GIVE_UP_MS = 5 * 60_000;
const PENDING_SYNC_INTERVAL_MS = 3_000;
const PENDING_SYNC_DURATION_MS = 30_000;
const FAST_SYNC_INTERVAL_MS = 3_000;
const FAST_SYNC_WINDOW_MS = 30_000;
const MEDIUM_SYNC_INTERVAL_MS = 5_000;
const MEDIUM_SYNC_WINDOW_MS = 120_000;
const SLOW_SYNC_INTERVAL_MS = 10_000;

const TRANSIENT_SYNC_ERROR_CODES = new Set([
  'PAYMENT_STATUS_UNCONFIRMED',
  'PAYMENT_PROVIDER_UNAVAILABLE',
]);

function isTransientSyncError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 503 &&
    error.code !== null &&
    TRANSIENT_SYNC_ERROR_CODES.has(error.code)
  );
}

function nextAutoSyncDelayMs(elapsedMs: number, pendingSync: boolean): number | null {
  if (pendingSync) {
    return elapsedMs < PENDING_SYNC_DURATION_MS ? PENDING_SYNC_INTERVAL_MS : null;
  }
  if (elapsedMs >= GIVE_UP_MS) return null;
  if (elapsedMs < FAST_SYNC_WINDOW_MS) return FAST_SYNC_INTERVAL_MS;
  if (elapsedMs < MEDIUM_SYNC_WINDOW_MS) return MEDIUM_SYNC_INTERVAL_MS;
  return SLOW_SYNC_INTERVAL_MS;
}

interface SyncCallOptions {
  force?: boolean;
  manual?: boolean;
  queueIfBusy?: boolean;
}

/**
 * Asks the server for the payment's outcome with controlled automatic `POST /payments/{id}/sync`
 * backoff (3 s -> 5 s -> 10 s until timeout), immediate foreground re-sync on returning from a UPI
 * app or bank, and coalesced follow-up syncs so in-flight requests never drop a foreground check.
 */
export function usePaymentStatus(
  paymentId: string,
  orderId: string | null,
  options?: {
    mode?: PaymentStatusMode;
    pendingSync?: boolean;
    switchedToCash?: boolean;
  },
) {
  const mode: PaymentStatusMode = options?.mode ?? 'verify';
  const pendingSync = options?.pendingSync === true;
  const initialSwitchedToCash = options?.switchedToCash === true;
  const queryClient = useQueryClient();
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [timedOut, setTimedOut] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncingPaymentId, setSyncingPaymentId] = useState<string | null>(null);
  const record = usePaymentRecord(paymentId, !timedOut && !initialSwitchedToCash);
  const refreshAfterPayment = useRefreshAfterPayment();
  const mountedRef = useRef(true);
  const activePaymentIdRef = useRef(paymentId);
  const refreshed = useRef(false);
  const syncInFlight = useRef(false);
  const pendingFollowUpSyncRef = useRef(false);
  const pendingFollowUpManualRef = useRef(false);
  const timedOutRef = useRef(timedOut);
  const stateRef = useRef<PaymentState | undefined>(undefined);

  const state = initialSwitchedToCash ? 'switched_to_cash' : record.data?.state;
  const isSettled = state === 'paid' || state === 'failed' || state === 'switched_to_cash';
  const now = useNow(1_000, !isSettled && !timedOut);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    activePaymentIdRef.current = paymentId;
    pendingFollowUpSyncRef.current = false;
    pendingFollowUpManualRef.current = false;
  }, [paymentId]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    timedOutRef.current = timedOut;
  }, [timedOut]);

  useEffect(() => {
    if (isSettled) return;
    const limitMs = pendingSync ? PENDING_SYNC_DURATION_MS : GIVE_UP_MS;
    const remaining = Math.max(0, startedAt + limitMs - Date.now());
    const id = setTimeout(() => setTimedOut(true), remaining);
    return () => clearTimeout(id);
  }, [isSettled, pendingSync, startedAt]);

  const runSync = useCallback(
    (opts: SyncCallOptions = {}) => {
      const execute = (force: boolean, manual: boolean, queueIfBusy: boolean) => {
        if (!paymentId || initialSwitchedToCash || !mountedRef.current) return;
        if (!force && stateRef.current && stateRef.current !== 'open') return;
        const requestedId = paymentId;
        if (syncInFlight.current) {
          if (queueIfBusy) {
            pendingFollowUpSyncRef.current = true;
            if (manual) {
              pendingFollowUpManualRef.current = true;
              setSyncingPaymentId(requestedId);
            }
          }
          return;
        }
        syncInFlight.current = true;
        if (manual) {
          setSyncingPaymentId(requestedId);
          setSyncError(null);
        }
        paymentsApi
          .sync(requestedId)
          .then((synced) => {
            if (!mountedRef.current || activePaymentIdRef.current !== requestedId) return;
            stateRef.current = synced.state;
            setSyncError(null);
            queryClient.setQueryData(queryKeys.payment(requestedId), synced);
          })
          .catch((e: unknown) => {
            if (!mountedRef.current || activePaymentIdRef.current !== requestedId) return;
            if (manual || timedOutRef.current || !isTransientSyncError(e)) {
              setSyncError(getErrorMessage(e));
            }
          })
          .finally(() => {
            syncInFlight.current = false;
            if (!mountedRef.current || activePaymentIdRef.current !== requestedId) return;
            if (pendingFollowUpSyncRef.current) {
              const followUpManual = pendingFollowUpManualRef.current;
              pendingFollowUpSyncRef.current = false;
              pendingFollowUpManualRef.current = false;
              const stillOpen = !stateRef.current || stateRef.current === 'open';
              if (stillOpen) {
                execute(followUpManual, followUpManual, false);
                return;
              }
            }
            setSyncingPaymentId((current) => (current === requestedId ? null : current));
          });
      };

      execute(opts.force === true, opts.manual === true, opts.queueIfBusy === true);
    },
    [initialSwitchedToCash, paymentId, queryClient],
  );

  // Skip t=0 sync for `intent` so it does not collide with UPI app launch; scheduled sync starts at 3 s
  // and foreground return triggers an immediate check.
  useEffect(() => {
    refreshed.current = false;
    if (!paymentId || initialSwitchedToCash) return;
    if (mode !== 'intent' || pendingSync) {
      runSync({ force: false, manual: false, queueIfBusy: false });
    }
  }, [initialSwitchedToCash, mode, paymentId, pendingSync, runSync]);

  // Controlled `setTimeout` auto-sync backoff while open: 3 s (first 30 s) -> 5 s (to 2 min) -> 10 s.
  useEffect(() => {
    if (!paymentId || initialSwitchedToCash || isSettled || timedOut) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const scheduleNext = () => {
      if (cancelled) return;
      const delay = nextAutoSyncDelayMs(Date.now() - startedAt, pendingSync);
      if (delay === null) return;
      timer = setTimeout(() => {
        timer = null;
        if (cancelled) return;
        runSync({ force: false, manual: false, queueIfBusy: false });
        scheduleNext();
      }, delay);
    };

    scheduleNext();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [initialSwitchedToCash, isSettled, paymentId, pendingSync, runSync, startedAt, timedOut]);

  // Decoupled from `useNow(1_000)`: subscribes once per paymentId and triggers when status is unknown or open.
  const handleForeground = useCallback(() => {
    if (!stateRef.current || stateRef.current === 'open') {
      runSync({ force: false, manual: false, queueIfBusy: true });
    }
  }, [runSync]);

  useOnAppForeground(handleForeground);

  const effectiveOrderId = orderId || record.data?.orderId || null;
  useEffect(() => {
    if (isSettled) {
      if (paymentId) clearPendingTopup(paymentId);
      if (record.data?.id && record.data.id !== paymentId) clearPendingTopup(record.data.id);
      if (!refreshed.current) {
        refreshed.current = true;
        refreshAfterPayment(effectiveOrderId);
      }
    }
  }, [effectiveOrderId, isSettled, paymentId, record.data?.id, refreshAfterPayment]);

  const checkAgain = useCallback(() => {
    if (timedOutRef.current) {
      timedOutRef.current = false;
      setTimedOut(false);
      setStartedAt(Date.now());
    }
    runSync({ force: true, manual: true, queueIfBusy: true });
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
    isSyncing: Boolean(paymentId) && syncingPaymentId === paymentId,
    syncError,
    errorMessage: syncError ?? (record.error ? getErrorMessage(record.error) : null),
    checkAgain,
  };
}

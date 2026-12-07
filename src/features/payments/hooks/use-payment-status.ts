import { useEffect, useRef, useState } from 'react';

import { useNow } from '@/hooks/use-now';
import { useOnAppForeground } from '@/hooks/use-app-state';

import { paymentsApi } from '../api/payments-api';
import { usePaymentRecord, useRefreshAfterPayment } from '../api/use-payment-queries';

export type StatusPhase = 'waiting' | 'paid' | 'failed' | 'timeout' | 'error';

const GIVE_UP_MS = 5 * 60_000;

/**
 * Asks the server for the payment's outcome: one sync on arrival and each time the app comes back
 * from the UPI app or the bank, then polling until it is paid, failed or five minutes have passed.
 */
export function usePaymentStatus(paymentId: string, orderId: string | null) {
  const [startedAt] = useState(() => Date.now());
  const [syncError, setSyncError] = useState<string | null>(null);
  const now = useNow(1_000);
  const timedOut = now - startedAt > GIVE_UP_MS;
  const record = usePaymentRecord(paymentId, !timedOut);
  const refreshAfterPayment = useRefreshAfterPayment();
  const refreshed = useRef(false);

  const sync = () => {
    if (!paymentId) return;
    paymentsApi
      .sync(paymentId)
      .then(() => {
        setSyncError(null);
        return record.refetch();
      })
      .catch((e: unknown) => setSyncError(e instanceof Error ? e.message : String(e)));
  };

  useEffect(() => {
    sync();
    // Once on arrival; later syncs come from the app returning to the foreground.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentId]);

  useOnAppForeground(sync);

  const state = record.data?.state;
  useEffect(() => {
    if (state && state !== 'open' && !refreshed.current) {
      refreshed.current = true;
      refreshAfterPayment(orderId);
    }
  }, [state, orderId, refreshAfterPayment]);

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
    errorMessage: syncError ?? (record.error ? record.error.message : null),
    checkAgain: sync,
  };
}

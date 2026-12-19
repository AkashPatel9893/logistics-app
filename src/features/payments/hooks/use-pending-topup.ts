import { useCallback, useEffect, useRef, useState } from 'react';

import { useOnAppForeground } from '@/hooks/use-app-state';
import { ApiError } from '@/utils/error';

import { paymentsApi } from '../api/payments-api';
import { useRefreshAfterPayment } from '../api/use-payment-queries';
import { clearPendingTopup, loadPendingTopup, type PendingTopup } from '../pending-topup';

/**
 * Tracks a locally persisted in-flight wallet top-up and silently checks `GET /payments/{id}` so
 * the Wallet screen can show a resume banner while open and clear it once the payment settles.
 */
export function usePendingTopup(isFocused = true) {
  const [pendingTopup, setPendingTopup] = useState<PendingTopup | null>(() => loadPendingTopup());
  const refreshAfterPayment = useRefreshAfterPayment();
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const refreshPendingTopup = useCallback(() => {
    const stored = loadPendingTopup();
    setPendingTopup(stored);
    abortRef.current?.abort();
    if (!stored) {
      abortRef.current = null;
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    void paymentsApi
      .get(stored.paymentId, controller.signal)
      .then((record) => {
        if (!mountedRef.current || controller.signal.aborted) return;
        if (record.state !== 'open') {
          clearPendingTopup(stored.paymentId);
          setPendingTopup(null);
          refreshAfterPayment(record.orderId);
        }
      })
      .catch((error: unknown) => {
        if (!mountedRef.current || controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 404) {
          clearPendingTopup(stored.paymentId);
          setPendingTopup(null);
        }
      });
  }, [refreshAfterPayment]);

  const handleForeground = useCallback(() => {
    if (!isFocused) return;
    refreshPendingTopup();
  }, [isFocused, refreshPendingTopup]);

  useOnAppForeground(handleForeground);

  return { pendingTopup, refreshPendingTopup };
}

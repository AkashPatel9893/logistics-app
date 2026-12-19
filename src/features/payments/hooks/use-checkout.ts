import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import type { UpiAppId } from '@/constants/payment-logos';
import { queryKeys } from '@/constants/query-keys';
import { getSelectedLanguage, translate } from '@/lib/i18n';
import { useRouter } from '@/services/navigation';
import { openAuthSession } from '@/services/navigation/browser';
import { ApiError, getErrorMessage } from '@/utils/error';
import { formatFare } from '@/utils/format';

import { paymentsApi } from '../api/payments-api';
import { useRefreshAfterPayment } from '../api/use-payment-queries';
import { clearPendingTopup, savePendingTopup } from '../pending-topup';
import {
  PAYMENT_RETURN_URL,
  type CheckoutMethod,
  type CheckoutTarget,
  type PaymentRecord,
} from '../payment-types';
import { openUpiApp } from '../upi-intent';

function newKey(): string {
  return `pay-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function sameMethod(a: CheckoutMethod | null, b: CheckoutMethod): boolean {
  return a !== null && JSON.stringify(a) === JSON.stringify(b);
}

interface StatusRouteOptions {
  paymentId: string;
  mode: 'intent' | 'collect' | 'verify';
  amount?: number;
  expiresAt?: string;
  upiUri?: string;
  upiApp?: UpiAppId;
  browserDismissed?: boolean;
  pendingSync?: boolean;
  switchedToCash?: boolean;
}

const RETURN_TO_PATH = {
  'pay-with': '/pay-with',
  'review-booking': '/review-booking',
} as const;

type ReturnToKey = keyof typeof RETURN_TO_PATH;

function resolveReturnToPath(raw: string | undefined): '/pay-with' | '/review-booking' | null {
  if (raw && raw in RETURN_TO_PATH) return RETURN_TO_PATH[raw as ReturnToKey];
  return null;
}

/**
 * Pay: create (or reuse) the payment on our backend, ask it to start Easebuzz with the chosen
 * method (or capture Ryno credits immediately), then do the one next step and hand over to the
 * status screen, which asks the server for the outcome.
 */
export function useCheckout(target: CheckoutTarget, existingPaymentId?: string, returnTo?: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const refreshAfterPayment = useRefreshAfterPayment();
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Retrying the same method reuses the key, so a lost response never opens a second payment.
  const attempt = useRef<{ key: string; method: CheckoutMethod | null }>({
    key: newKey(),
    method: null,
  });
  const reusablePaymentId = useRef<string | null>(existingPaymentId || null);

  const resetAttempt = () => {
    attempt.current = { key: newKey(), method: null };
  };

  const persistPendingTopup = (paymentId: string, amount?: number) => {
    if (target.kind !== 'topup') return;
    const resolvedAmount = amount && amount > 0 ? amount : target.amount;
    savePendingTopup({ paymentId, amount: resolvedAmount, returnTo });
  };

  const showStatus = ({
    paymentId,
    mode,
    amount,
    expiresAt = '',
    upiUri = '',
    upiApp,
    browserDismissed = false,
    pendingSync = false,
    switchedToCash = false,
  }: StatusRouteOptions) => {
    const resolvedAmount =
      amount && amount > 0 ? amount : target.kind === 'topup' ? target.amount : 0;
    router.replace({
      pathname: '/payment-status',
      params: {
        paymentId,
        mode,
        expiresAt,
        for: target.kind,
        orderId: target.kind === 'order' ? target.orderId : '',
        amount: resolvedAmount > 0 ? String(resolvedAmount) : '',
        upiUri,
        upiApp: upiApp ?? '',
        browserDismissed: browserDismissed ? '1' : '',
        ...(pendingSync ? { pendingSync: '1' } : {}),
        ...(switchedToCash ? { switchedToCash: '1' } : {}),
        ...(returnTo ? { returnTo } : {}),
      },
    });
  };

  const pay = async (method: CheckoutMethod) => {
    const tr = (key: Parameters<typeof translate>[1]) => translate(getSelectedLanguage(), key);
    if (isStarting) return;
    if (target.kind === 'topup' && (!Number.isFinite(target.amount) || target.amount <= 0)) {
      setError(tr('payment.errValidTopupAmount'));
      return;
    }
    if (target.kind === 'order' && !target.orderId) {
      setError(tr('payment.errOrderMissing'));
      return;
    }
    if (!sameMethod(attempt.current.method, method)) attempt.current = { key: newKey(), method };
    setIsStarting(true);
    setError(null);
    let activePayment: PaymentRecord | null = null;
    try {
      if (method.kind === 'RYNO_WALLET') {
        if (target.kind !== 'order') {
          setError(tr('payment.errCreditsTripOnly'));
          return;
        }
        const payment = await paymentsApi.createForOrder(
          target.orderId,
          method,
          attempt.current.key,
        );
        activePayment = payment;
        if (payment.state === 'paid' || payment.state === 'switched_to_cash') {
          resetAttempt();
          refreshAfterPayment(target.orderId);
          showStatus({ paymentId: payment.id, mode: 'verify', amount: payment.amount });
          return;
        }
        if (payment.state === 'failed') {
          resetAttempt();
          setError(tr('payment.errCreditsFailed'));
          return;
        }
        resetAttempt();
        setError(tr('payment.errOnlineAlreadyOpen'));
        return;
      }

      const payment: PaymentRecord =
        target.kind === 'topup' && reusablePaymentId.current
          ? {
              id: reusablePaymentId.current,
              orderId: null,
              paymentReference: null,
              purpose: 'WALLET_TOPUP',
              amount: target.amount,
              refundedAmount: 0,
              status: 'CREATED',
              state: 'open',
              paidAt: null,
              failureCode: null,
              refunds: [],
            }
          : target.kind === 'order'
            ? await paymentsApi.createForOrder(target.orderId, method, attempt.current.key)
            : await paymentsApi.createTopup(target.amount, method, attempt.current.key);
      activePayment = payment;
      if (payment.state === 'paid' || payment.state === 'switched_to_cash') {
        resetAttempt();
        reusablePaymentId.current = null;
        if (target.kind === 'topup') clearPendingTopup(payment.id);
        refreshAfterPayment(target.kind === 'order' ? target.orderId : null);
        showStatus({ paymentId: payment.id, mode: 'verify', amount: payment.amount });
        return;
      }
      if (payment.state === 'failed') {
        resetAttempt();
        reusablePaymentId.current = null;
        if (target.kind === 'topup') clearPendingTopup(payment.id);
        setError(tr('payment.errCouldNotStart'));
        return;
      }
      const next = await paymentsApi.start(payment.id, method, `${attempt.current.key}-start`);
      if (next.type === 'upi_intent') {
        const chosenApp = method.kind === 'UPI_INTENT' ? method.app : undefined;
        try {
          await openUpiApp(next.upiUri, chosenApp);
        } catch {
          resetAttempt();
          setError(tr('payment.errNoUpiApp'));
          return;
        }
        resetAttempt();
        reusablePaymentId.current = null;
        persistPendingTopup(payment.id, payment.amount);
        showStatus({
          paymentId: payment.id,
          mode: 'intent',
          amount: payment.amount,
          upiUri: next.upiUri,
          upiApp: chosenApp,
        });
      } else if (next.type === 'upi_collect') {
        resetAttempt();
        reusablePaymentId.current = null;
        persistPendingTopup(payment.id, payment.amount);
        showStatus({
          paymentId: payment.id,
          mode: 'collect',
          amount: payment.amount,
          expiresAt: next.expiresAt ?? '',
        });
      } else {
        persistPendingTopup(payment.id, payment.amount);
        const browserResult = await openAuthSession(next.url, PAYMENT_RETURN_URL);
        resetAttempt();
        reusablePaymentId.current = null;
        showStatus({
          paymentId: payment.id,
          mode: 'verify',
          amount: payment.amount,
          browserDismissed: browserResult === 'dismissed',
        });
      }
    } catch (e) {
      if (e instanceof ApiError) {
        const isDefinitive4xx =
          e.status !== null &&
          e.status >= 400 &&
          e.status < 500 &&
          e.code !== 'REQUEST_IN_PROGRESS';
        if (isDefinitive4xx) {
          resetAttempt();
          reusablePaymentId.current = null;
        }
        if (e.status === 409 && e.code === 'INSUFFICIENT_BALANCE') {
          void queryClient.invalidateQueries({ queryKey: queryKeys.wallet });
          void queryClient.invalidateQueries({ queryKey: queryKeys.walletBalance });
          setError(tr('payment.errInsufficientBalance'));
          return;
        }
        if (e.status === 409 && (e.code === 'PAYMENT_ALREADY_PAID' || e.code === 'ALREADY_PAID')) {
          if (target.kind === 'topup' && activePayment) clearPendingTopup(activePayment.id);
          refreshAfterPayment(target.kind === 'order' ? target.orderId : null);
          if (activePayment) {
            showStatus({
              paymentId: activePayment.id,
              mode: 'verify',
              amount: activePayment.amount,
            });
          } else {
            const returnToPath = target.kind === 'topup' ? resolveReturnToPath(returnTo) : null;
            if (returnToPath) {
              if (router.canDismiss()) router.dismissTo(returnToPath);
              else router.replace(returnToPath);
              return;
            }
            if (router.canDismiss()) router.dismissAll();
            if (target.kind === 'order' && target.orderId) {
              router.push({ pathname: '/order-tracking', params: { orderId: target.orderId } });
            } else {
              router.push('/wallet');
            }
          }
          return;
        }
        if (e.status === 503 && e.code === 'PAYMENT_START_PENDING') {
          const pendingId =
            (typeof e.details?.payment_id === 'string' && e.details.payment_id.trim()) ||
            activePayment?.id ||
            '';
          if (pendingId) {
            resetAttempt();
            reusablePaymentId.current = null;
            persistPendingTopup(pendingId, activePayment?.amount);
            showStatus({
              paymentId: pendingId,
              mode: 'verify',
              amount: activePayment?.amount,
              pendingSync: true,
            });
            return;
          }
        }
        if (e.status === 409 && e.code === 'PAYMENT_NOT_DUE') {
          refreshAfterPayment(target.kind === 'order' ? target.orderId : null);
          showStatus({
            paymentId: activePayment?.id ?? '',
            mode: 'verify',
            amount: activePayment?.amount,
            switchedToCash: !activePayment?.id,
          });
          return;
        }
        if (e.status === 422 && e.code === 'AMOUNT_MISMATCH') {
          refreshAfterPayment(target.kind === 'order' ? target.orderId : null);
          const rawDue = e.details?.amount_due;
          const amountDue = rawDue != null && rawDue !== '' ? Number(rawDue) : NaN;
          if (Number.isFinite(amountDue)) {
            setError(
              translate(getSelectedLanguage(), 'payment.errAmountMismatch', {
                amount: formatFare(amountDue),
              }),
            );
            return;
          }
          setError(getErrorMessage(e));
          return;
        }
        if (e.status === 422 && e.code === 'METHOD_UNAVAILABLE') {
          void queryClient.invalidateQueries({ queryKey: queryKeys.checkoutOptions });
          setError(getErrorMessage(e));
          return;
        }
      }
      setError(getErrorMessage(e));
    } finally {
      setIsStarting(false);
    }
  };

  return { pay, isStarting, error, clearError: () => setError(null) };
}

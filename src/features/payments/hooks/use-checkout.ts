import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import type { UpiAppId } from '@/constants/payment-logos';
import { queryKeys } from '@/constants/query-keys';
import { useRouter } from '@/services/navigation';
import { openAuthSession } from '@/services/navigation/browser';
import { ApiError, getErrorMessage } from '@/utils/error';

import { paymentsApi } from '../api/payments-api';
import { useRefreshAfterPayment } from '../api/use-payment-queries';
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
}

/**
 * Pay: create (or reuse) the payment on our backend, ask it to start Easebuzz with the chosen
 * method (or capture Ryno credits immediately), then do the one next step and hand over to the
 * status screen, which asks the server for the outcome.
 */
export function useCheckout(target: CheckoutTarget, existingPaymentId?: string) {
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

  const showStatus = ({
    paymentId,
    mode,
    amount,
    expiresAt = '',
    upiUri = '',
    upiApp,
    browserDismissed = false,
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
      },
    });
  };

  const pay = async (method: CheckoutMethod) => {
    if (isStarting) return;
    if (target.kind === 'topup' && (!Number.isFinite(target.amount) || target.amount <= 0)) {
      setError('Enter a valid amount to add to your Ryno credits.');
      return;
    }
    if (target.kind === 'order' && !target.orderId) {
      setError('Order details are missing. Please go back and try again.');
      return;
    }
    if (!sameMethod(attempt.current.method, method)) attempt.current = { key: newKey(), method };
    setIsStarting(true);
    setError(null);
    let activePayment: PaymentRecord | null = null;
    try {
      if (method.kind === 'RYNO_WALLET') {
        if (target.kind !== 'order') {
          setError('Ryno credits can only be used to pay for a trip.');
          return;
        }
        const payment = await paymentsApi.createForOrder(
          target.orderId,
          method,
          attempt.current.key,
        );
        activePayment = payment;
        if (payment.state === 'paid') {
          resetAttempt();
          refreshAfterPayment(target.orderId);
          showStatus({ paymentId: payment.id, mode: 'verify', amount: payment.amount });
          return;
        }
        if (payment.state === 'failed') {
          resetAttempt();
          setError(
            'Could not complete payment with Ryno credits. Please try again or pick another method.',
          );
          return;
        }
        resetAttempt();
        setError(
          'An online payment is already open for this trip. Finish it with UPI, card, or netbanking, or try Ryno credits once it expires.',
        );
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
      if (payment.state === 'paid') {
        resetAttempt();
        reusablePaymentId.current = null;
        refreshAfterPayment(target.kind === 'order' ? target.orderId : null);
        showStatus({ paymentId: payment.id, mode: 'verify', amount: payment.amount });
        return;
      }
      if (payment.state === 'failed') {
        resetAttempt();
        reusablePaymentId.current = null;
        setError(
          'Could not start this payment. Please try again or choose another payment method.',
        );
        return;
      }
      const next = await paymentsApi.start(payment.id, method, `${attempt.current.key}-start`);
      if (next.type === 'upi_intent') {
        const chosenApp = method.kind === 'UPI_INTENT' ? method.app : undefined;
        try {
          await openUpiApp(next.upiUri, chosenApp);
        } catch {
          resetAttempt();
          setError('No UPI app could open this payment. Try paying with your UPI ID instead.');
          return;
        }
        resetAttempt();
        reusablePaymentId.current = null;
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
        showStatus({
          paymentId: payment.id,
          mode: 'collect',
          amount: payment.amount,
          expiresAt: next.expiresAt ?? '',
        });
      } else {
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
          setError(
            'Insufficient Ryno credits balance. Add money or choose another payment method.',
          );
          return;
        }
        if (e.status === 409 && (e.code === 'PAYMENT_ALREADY_PAID' || e.code === 'ALREADY_PAID')) {
          refreshAfterPayment(target.kind === 'order' ? target.orderId : null);
          if (activePayment) {
            showStatus({
              paymentId: activePayment.id,
              mode: 'verify',
              amount: activePayment.amount,
            });
          } else {
            if (router.canDismiss()) router.dismissAll();
            if (target.kind === 'order' && target.orderId) {
              router.push({ pathname: '/order-tracking', params: { orderId: target.orderId } });
            } else {
              router.push('/wallet');
            }
          }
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

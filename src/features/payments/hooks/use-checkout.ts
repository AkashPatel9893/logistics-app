import { useRef, useState } from 'react';

import type { UpiAppId } from '@/constants/payment-logos';
import { useRouter } from '@/services/navigation';
import { openAuthSession } from '@/services/navigation/browser';
import { getErrorMessage } from '@/utils/error';

import { paymentsApi } from '../api/payments-api';
import { PAYMENT_RETURN_URL, type CheckoutMethod, type CheckoutTarget } from '../payment-types';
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
}

/**
 * Pay: create (or reuse) the payment on our backend, ask it to start Easebuzz with the chosen
 * method (or capture Ryno credits immediately), then do the one next step and hand over to the
 * status screen, which asks the server for the outcome.
 */
export function useCheckout(target: CheckoutTarget) {
  const router = useRouter();
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Retrying the same method reuses the key, so a lost response never opens a second payment.
  const attempt = useRef<{ key: string; method: CheckoutMethod | null }>({
    key: newKey(),
    method: null,
  });

  const showStatus = ({
    paymentId,
    mode,
    amount,
    expiresAt = '',
    upiUri = '',
    upiApp,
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
      },
    });
  };

  const pay = async (method: CheckoutMethod) => {
    if (isStarting) return;
    if (!sameMethod(attempt.current.method, method)) attempt.current = { key: newKey(), method };
    setIsStarting(true);
    setError(null);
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
        if (payment.state === 'paid') {
          attempt.current = { key: newKey(), method: null };
          showStatus({ paymentId: payment.id, mode: 'verify', amount: payment.amount });
          return;
        }
        setError(
          'An online payment is already open for this trip. Finish it with UPI or netbanking, or try Ryno credits once it expires.',
        );
        return;
      }

      const payment =
        target.kind === 'order'
          ? await paymentsApi.createForOrder(target.orderId, method, attempt.current.key)
          : await paymentsApi.createTopup(target.amount, method, attempt.current.key);
      if (payment.state === 'paid') {
        attempt.current = { key: newKey(), method: null };
        showStatus({ paymentId: payment.id, mode: 'verify', amount: payment.amount });
        return;
      }
      const next = await paymentsApi.start(payment.id, method, `${attempt.current.key}-start`);
      if (next.type === 'upi_intent') {
        const chosenApp = method.kind === 'UPI_INTENT' ? method.app : undefined;
        try {
          await openUpiApp(next.upiUri, chosenApp);
        } catch {
          setError('No UPI app could open this payment. Try paying with your UPI ID instead.');
          return;
        }
        showStatus({
          paymentId: payment.id,
          mode: 'intent',
          amount: payment.amount,
          upiUri: next.upiUri,
          upiApp: chosenApp,
        });
      } else if (next.type === 'upi_collect') {
        showStatus({
          paymentId: payment.id,
          mode: 'collect',
          amount: payment.amount,
          expiresAt: next.expiresAt ?? '',
        });
      } else {
        await openAuthSession(next.url, PAYMENT_RETURN_URL);
        showStatus({ paymentId: payment.id, mode: 'verify', amount: payment.amount });
      }
      // A new attempt after this one is a new payment request.
      attempt.current = { key: newKey(), method: null };
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setIsStarting(false);
    }
  };

  return { pay, isStarting, error, clearError: () => setError(null) };
}

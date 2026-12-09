import { useRef, useState } from 'react';

import { Linking } from '@/services/native/native';
import { useRouter } from '@/services/navigation';
import { openAuthSession } from '@/services/navigation/browser';
import { getErrorMessage } from '@/utils/error';

import { paymentsApi } from '../api/payments-api';
import { PAYMENT_RETURN_URL, type CheckoutMethod, type CheckoutTarget } from '../payment-types';

function newKey(): string {
  return `pay-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function sameMethod(a: CheckoutMethod | null, b: CheckoutMethod): boolean {
  return a !== null && JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Pay: create (or reuse) the payment on our backend, ask it to start Easebuzz with the chosen
 * method, then do the one next step it returns (open the UPI app, wait for a collect request, or
 * open the bank page) and hand over to the status screen, which asks the server for the outcome.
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

  const showStatus = (paymentId: string, mode: 'intent' | 'collect' | 'verify', expiresAt = '') =>
    router.replace({
      pathname: '/payment-status',
      params: {
        paymentId,
        mode,
        expiresAt,
        for: target.kind,
        orderId: target.kind === 'order' ? target.orderId : '',
      },
    });

  const pay = async (method: CheckoutMethod) => {
    if (isStarting) return;
    if (!sameMethod(attempt.current.method, method)) attempt.current = { key: newKey(), method };
    setIsStarting(true);
    setError(null);
    try {
      const payment =
        target.kind === 'order'
          ? await paymentsApi.createForOrder(target.orderId, method, attempt.current.key)
          : await paymentsApi.createTopup(target.amount, method, attempt.current.key);
      if (payment.state === 'paid') {
        showStatus(payment.id, 'verify');
        return;
      }
      const next = await paymentsApi.start(payment.id, method, `${attempt.current.key}-start`);
      if (next.type === 'upi_intent') {
        try {
          await Linking.openURL(next.upiUri);
        } catch {
          setError('No UPI app could open this payment. Try paying with your UPI ID instead.');
          return;
        }
        showStatus(payment.id, 'intent');
      } else if (next.type === 'upi_collect') {
        showStatus(payment.id, 'collect', next.expiresAt ?? '');
      } else {
        await openAuthSession(next.url, PAYMENT_RETURN_URL);
        showStatus(payment.id, 'verify');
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

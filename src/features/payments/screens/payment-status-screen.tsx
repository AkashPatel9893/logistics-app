import { AppSpinner } from '@/components/feedback';
import { AnimatedView, FocusAwareStatusBar } from '@/components/layout';
import { AppText, AppView, Button, Icon, type IconName } from '@/components/ui';
import type { ThemeColor } from '@/theme/use-theme-color';
import { enterFromBelow } from '@/theme/motion';
import { formatFare } from '@/utils/format';
import { useLocalSearchParams, useRouter } from '@/services/navigation';

import { usePaymentStatus, type StatusPhase } from '../hooks/use-payment-status';

type Mode = 'intent' | 'collect' | 'verify';

function waitingCopy(mode: Mode, secondsLeft: number | null): { title: string; body: string } {
  if (mode === 'intent') {
    return {
      title: 'Finish in your UPI app',
      body: 'Approve the payment in your UPI app, then come back here. We check it with the bank.',
    };
  }
  if (mode === 'collect') {
    const left =
      secondsLeft !== null && secondsLeft > 0
        ? ` within ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`
        : '';
    return {
      title: 'Approve the request',
      body: `We sent a payment request to your UPI ID. Open your UPI app and approve it${left}.`,
    };
  }
  return { title: 'Confirming your payment', body: 'This usually takes a few seconds.' };
}

const RESULT: Record<
  Exclude<StatusPhase, 'waiting'>,
  { icon: IconName; tone: ThemeColor; tint: string; title: string; body: string }
> = {
  paid: {
    icon: 'circle-check',
    tone: 'success',
    tint: 'bg-success/15',
    title: 'Payment successful',
    body: 'Thanks! Your payment is confirmed.',
  },
  failed: {
    icon: 'circle-x',
    tone: 'danger',
    tint: 'bg-danger-soft',
    title: 'Payment failed',
    body: 'No money was taken, or it will be returned by your bank. Try another method.',
  },
  timeout: {
    icon: 'clock',
    tone: 'foreground',
    tint: 'bg-surface-muted',
    title: 'Still waiting for the bank',
    body: 'If money left your account it will show up here once the bank confirms. You can check again.',
  },
  error: {
    icon: 'circle-alert',
    tone: 'danger',
    tint: 'bg-danger-soft',
    title: "We couldn't check this payment",
    body: 'Check your connection and try again.',
  },
};

/**
 * After Pay: waits for the server to confirm the payment with Easebuzz (never the app's own word),
 * then shows Paid / Failed / Still waiting, Uber-style, with the one next action.
 */
export function PaymentStatusScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    paymentId?: string;
    mode?: string;
    expiresAt?: string;
    for?: string;
    orderId?: string;
  }>();
  const mode: Mode = params.mode === 'intent' || params.mode === 'collect' ? params.mode : 'verify';
  const orderId = params.orderId || null;
  const { phase, payment, now, errorMessage, checkAgain } = usePaymentStatus(
    params.paymentId ?? '',
    orderId,
  );

  const expiresAt = params.expiresAt ? Date.parse(params.expiresAt) : NaN;
  const secondsLeft = Number.isFinite(expiresAt)
    ? Math.max(0, Math.round((expiresAt - now) / 1000))
    : null;

  const done = () => {
    router.dismissAll();
    if (orderId) router.push({ pathname: '/order-tracking', params: { orderId } });
    else if (params.for === 'topup') router.push('/wallet');
  };
  const tryAgain = () =>
    router.replace({
      pathname: '/checkout',
      params:
        params.for === 'topup'
          ? { for: 'topup', amount: String(payment?.amount ?? '') }
          : { for: 'order', orderId: orderId ?? '' },
    });

  const result = phase === 'waiting' ? null : RESULT[phase];
  const waiting = waitingCopy(mode, secondsLeft);

  return (
    <AppView className="flex-1 bg-background px-5 pt-safe pb-safe-offset-4">
      <FocusAwareStatusBar />
      <AppView className="flex-1 justify-center">
        <AnimatedView key={phase} entering={enterFromBelow(0)} className="items-center">
          {result ? (
            <AppView center className={`mb-6 size-20 rounded-full ${result.tint}`}>
              <Icon name={result.icon} size={40} tone={result.tone} />
            </AppView>
          ) : (
            <AppView center className="mb-6 size-20 rounded-full bg-surface-muted">
              <AppSpinner size="large" />
            </AppView>
          )}
          <AppText
            accessibilityRole="header"
            className="text-center text-heading-md font-bold tracking-tight text-foreground"
          >
            {result ? result.title : waiting.title}
          </AppText>
          {payment ? (
            <AppText className="mt-2 text-heading-xs font-semibold tabular-nums text-foreground">
              {formatFare(payment.amount)}
            </AppText>
          ) : null}
          <AppText className="mt-3 text-center text-paragraph-md text-muted">
            {result ? result.body : waiting.body}
          </AppText>
          {phase === 'error' && errorMessage ? (
            <AppText className="mt-2 text-center text-label-sm text-muted">{errorMessage}</AppText>
          ) : null}
        </AnimatedView>
      </AppView>

      {phase === 'paid' ? (
        <Button label="Done" variant="primary" size="lg" onPress={done} />
      ) : phase === 'failed' ? (
        <AppView className="gap-3">
          <Button label="Try another method" variant="primary" size="lg" onPress={tryAgain} />
          <Button label="Not now" variant="ghost" size="lg" onPress={done} />
        </AppView>
      ) : phase === 'waiting' ? (
        <Button label="I've paid, check now" variant="secondary" size="lg" onPress={checkAgain} />
      ) : (
        <AppView className="gap-3">
          <Button label="Check again" variant="primary" size="lg" onPress={checkAgain} />
          <Button label="Not now" variant="ghost" size="lg" onPress={done} />
        </AppView>
      )}
    </AppView>
  );
}

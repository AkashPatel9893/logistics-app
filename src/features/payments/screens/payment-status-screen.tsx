import { useState } from 'react';

import { AppSpinner } from '@/components/feedback';
import { AnimatedView, FocusAwareStatusBar } from '@/components/layout';
import { AppText, AppView, Button, Icon, type IconName } from '@/components/ui';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { useLocalSearchParams, useRouter } from '@/services/navigation';
import { enterFromBelow } from '@/theme/motion';
import type { ThemeColor } from '@/theme/use-theme-color';
import { getErrorMessage } from '@/utils/error';
import { formatFare } from '@/utils/format';

import { useRetryPayment } from '../api/use-payment-queries';
import { usePaymentStatus, type StatusPhase } from '../hooks/use-payment-status';
import type { PaymentRecord } from '../payment-types';
import { openUpiApp, parseUpiAppId, upiAppLabel } from '../upi-intent';

type Mode = 'intent' | 'collect' | 'verify';

const RETURN_TO_PATH = {
  'pay-with': '/pay-with',
  'review-booking': '/review-booking',
} as const;

type ReturnToKey = keyof typeof RETURN_TO_PATH;

function resolveReturnToPath(raw: string | undefined): '/pay-with' | '/review-booking' | null {
  if (raw && raw in RETURN_TO_PATH) return RETURN_TO_PATH[raw as ReturnToKey];
  return null;
}

function isOrderPurpose(purpose: string | null | undefined): boolean {
  return purpose === 'ORDER' || Boolean(purpose?.startsWith('ORDER_'));
}

function resolveTargetFor(
  payment: PaymentRecord | null,
  resolvedOrderId: string | null,
  paramFor: string | undefined,
): 'order' | 'topup' | null {
  if (resolvedOrderId || isOrderPurpose(payment?.purpose)) return 'order';
  if (payment?.purpose === 'WALLET_TOPUP') return 'topup';
  if (paramFor === 'order' || paramFor === 'topup') return paramFor;
  return null;
}

const RESULT: Record<
  Exclude<StatusPhase, 'waiting'>,
  {
    icon: IconName;
    tone: ThemeColor;
    tint: string;
    titleKey: TranslationKey;
    bodyKey: TranslationKey;
  }
> = {
  paid: {
    icon: 'circle-check',
    tone: 'success',
    tint: 'bg-success/15',
    titleKey: 'payment.status.paidTitle',
    bodyKey: 'payment.status.paidBody',
  },
  failed: {
    icon: 'circle-x',
    tone: 'danger',
    tint: 'bg-danger-soft',
    titleKey: 'payment.status.failedTitle',
    bodyKey: 'payment.status.failedBody',
  },
  timeout: {
    icon: 'clock',
    tone: 'foreground',
    tint: 'bg-surface-muted',
    titleKey: 'payment.status.timeoutTitle',
    bodyKey: 'payment.status.timeoutBody',
  },
  error: {
    icon: 'circle-alert',
    tone: 'danger',
    tint: 'bg-danger-soft',
    titleKey: 'payment.status.errorTitle',
    bodyKey: 'common.checkConnectionRetry',
  },
};

/**
 * After Pay: waits for the server to confirm the payment with Easebuzz (never the app's own word),
 * then shows Paid / Failed / Still waiting, Uber-style, with safe recovery actions.
 */
export function PaymentStatusScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{
    paymentId?: string;
    mode?: string;
    expiresAt?: string;
    for?: string;
    orderId?: string;
    amount?: string;
    upiUri?: string;
    upiApp?: string;
    browserDismissed?: string;
    returnTo?: string;
  }>();
  const mode: Mode = params.mode === 'intent' || params.mode === 'collect' ? params.mode : 'verify';
  const browserDismissed = params.browserDismissed === '1';
  const upiUri = params.upiUri || null;
  const upiApp = parseUpiAppId(params.upiApp);
  const [reopenError, setReopenError] = useState<string | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);
  const retryMutation = useRetryPayment();
  const { phase, payment, now, isSyncing, syncError, errorMessage, checkAgain } = usePaymentStatus(
    params.paymentId ?? '',
    params.orderId || null,
  );

  const resolvedOrderId = params.orderId || payment?.orderId || null;
  const targetFor = resolveTargetFor(payment, resolvedOrderId, params.for);
  const returnToPath = !resolvedOrderId ? resolveReturnToPath(params.returnTo) : null;

  const paramAmount = Number(params.amount);
  const displayAmount =
    payment && payment.amount > 0
      ? payment.amount
      : Number.isFinite(paramAmount) && paramAmount > 0
        ? paramAmount
        : null;

  const expiresAt = params.expiresAt ? Date.parse(params.expiresAt) : NaN;
  const secondsLeft = Number.isFinite(expiresAt)
    ? Math.max(0, Math.round((expiresAt - now) / 1000))
    : null;

  const canRetryPayment = Boolean(payment && payment.status === 'FAILED');
  const canTryAnotherMethod =
    (targetFor === 'order' && Boolean(resolvedOrderId)) ||
    (targetFor === 'topup' && displayAmount !== null && displayAmount > 0);

  const done = () => {
    if (returnToPath) {
      if (router.canDismiss()) router.dismissTo(returnToPath);
      else router.replace(returnToPath);
      return;
    }
    if (router.canDismiss()) {
      router.dismissAll();
      if (resolvedOrderId) {
        router.push({ pathname: '/order-tracking', params: { orderId: resolvedOrderId } });
      } else if (targetFor === 'topup') {
        router.push('/wallet');
      }
      return;
    }
    if (resolvedOrderId) {
      router.replace({ pathname: '/order-tracking', params: { orderId: resolvedOrderId } });
    } else if (targetFor === 'topup') {
      router.replace('/wallet');
    } else {
      router.replace('/(tabs)/orders');
    }
  };

  const tryAgain = () => {
    if (targetFor === 'topup') {
      router.replace({
        pathname: '/checkout',
        params: {
          for: 'topup',
          amount: displayAmount !== null ? String(displayAmount) : '',
          ...(params.returnTo ? { returnTo: params.returnTo } : {}),
        },
      });
      return;
    }
    if (resolvedOrderId) {
      router.replace({
        pathname: '/checkout',
        params: { for: 'order', orderId: resolvedOrderId },
      });
      return;
    }
    done();
  };

  const handleRetryPayment = async () => {
    if (!payment || retryMutation.isPending) return;
    setRetryError(null);
    try {
      const retried = await retryMutation.mutateAsync(payment.id);
      if (retried.state === 'failed') {
        setRetryError(t('payment.status.errRestartFailed'));
        return;
      }
      const nextOrderId = resolvedOrderId || retried.orderId;
      if (nextOrderId || isOrderPurpose(retried.purpose)) {
        if (nextOrderId) {
          router.replace({
            pathname: '/checkout',
            params: { for: 'order', orderId: nextOrderId },
          });
          return;
        }
      }
      const topupAmount = retried.amount > 0 ? retried.amount : (displayAmount ?? 0);
      router.replace({
        pathname: '/checkout',
        params: {
          for: 'topup',
          amount: topupAmount > 0 ? String(topupAmount) : '',
          paymentId: retried.id,
          ...(params.returnTo ? { returnTo: params.returnTo } : {}),
        },
      });
    } catch (e) {
      setRetryError(getErrorMessage(e));
    }
  };

  const reopenUpi = async () => {
    if (!upiUri) return;
    setReopenError(null);
    try {
      await openUpiApp(upiUri, upiApp);
    } catch {
      setReopenError(t('payment.status.errReopenUpi'));
    }
  };

  const result = phase === 'waiting' ? null : RESULT[phase];
  const waiting =
    mode === 'intent'
      ? { title: t('payment.status.intentTitle'), body: t('payment.status.intentBody') }
      : mode === 'collect'
        ? {
            title: t('payment.status.collectTitle'),
            body:
              secondsLeft !== null && secondsLeft > 0
                ? t('payment.status.collectBodyWithTime', {
                    time: `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`,
                  })
                : t('payment.status.collectBody'),
          }
        : browserDismissed
          ? { title: t('payment.status.dismissedTitle'), body: t('payment.status.dismissedBody') }
          : {
              title: t('payment.status.confirmingTitle'),
              body: t('payment.status.confirmingBody'),
            };
  const inlineError =
    phase === 'waiting'
      ? (reopenError ?? syncError)
      : phase === 'timeout'
        ? syncError
        : phase === 'failed'
          ? retryError
          : null;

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
            {result ? t(result.titleKey) : waiting.title}
          </AppText>
          {displayAmount !== null ? (
            <AppText className="mt-2 text-heading-xs font-semibold tabular-nums text-foreground">
              {formatFare(displayAmount)}
            </AppText>
          ) : null}
          <AppText className="mt-3 text-center text-paragraph-md text-muted">
            {result ? t(result.bodyKey) : waiting.body}
          </AppText>
          {phase === 'paid' && payment?.paymentReference ? (
            <AppView className="mt-4 rounded-xl bg-surface-muted px-3.5 py-2">
              <AppText className="text-center text-label-xs font-medium tabular-nums text-muted">
                {t('payment.status.refLabel', { ref: payment.paymentReference })}
              </AppText>
            </AppView>
          ) : null}
          {phase === 'error' && errorMessage ? (
            <AppText className="mt-2 text-center text-label-sm text-muted">{errorMessage}</AppText>
          ) : null}
          {inlineError ? (
            <AppText className="mt-3 text-center text-label-sm text-danger">{inlineError}</AppText>
          ) : null}
        </AnimatedView>
      </AppView>

      {phase === 'paid' ? (
        <Button label={t('common.done')} variant="primary" size="lg" onPress={done} />
      ) : phase === 'failed' ? (
        <AppView className="gap-3">
          {canRetryPayment ? (
            <Button
              label={t('payment.status.retryPayment')}
              variant="primary"
              size="lg"
              loading={retryMutation.isPending}
              onPress={() => void handleRetryPayment()}
            />
          ) : null}
          {canTryAnotherMethod ? (
            <Button
              label={t('payment.status.tryAnotherMethod')}
              variant={canRetryPayment ? 'secondary' : 'primary'}
              size="lg"
              disabled={retryMutation.isPending}
              onPress={tryAgain}
            />
          ) : null}
          <Button label={t('common.notNow')} variant="ghost" size="lg" onPress={done} />
        </AppView>
      ) : phase === 'waiting' ? (
        <AppView className="gap-3">
          <Button
            label={syncError ? t('common.checkAgain') : t('payment.status.ivePaidCheck')}
            variant="primary"
            size="lg"
            loading={isSyncing}
            onPress={checkAgain}
          />
          {mode === 'intent' && upiUri ? (
            <Button
              label={t('payment.status.reopenApp', { app: upiAppLabel(upiApp) })}
              variant="secondary"
              size="lg"
              onPress={() => void reopenUpi()}
            />
          ) : null}
          {canTryAnotherMethod ? (
            <Button
              label={t('payment.status.tryAnotherMethod')}
              variant={mode === 'intent' && upiUri ? 'ghost' : 'secondary'}
              size="lg"
              onPress={tryAgain}
            />
          ) : null}
          {mode === 'verify' || !canTryAnotherMethod ? (
            <Button label={t('common.back')} variant="ghost" size="lg" onPress={done} />
          ) : null}
        </AppView>
      ) : phase === 'timeout' ? (
        <AppView className="gap-3">
          <Button
            label={t('common.checkAgain')}
            variant="primary"
            size="lg"
            loading={isSyncing}
            onPress={checkAgain}
          />
          {canTryAnotherMethod ? (
            <Button
              label={t('payment.status.tryAnotherMethod')}
              variant="secondary"
              size="lg"
              onPress={tryAgain}
            />
          ) : null}
          <Button label={t('common.notNow')} variant="ghost" size="lg" onPress={done} />
        </AppView>
      ) : (
        <AppView className="gap-3">
          <Button
            label={t('common.checkAgain')}
            variant="primary"
            size="lg"
            loading={isSyncing}
            onPress={checkAgain}
          />
          <Button label={t('common.back')} variant="ghost" size="lg" onPress={done} />
        </AppView>
      )}
    </AppView>
  );
}

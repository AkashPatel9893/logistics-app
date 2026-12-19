import { useCallback, useEffect, useLayoutEffect, useState } from 'react';

import { AppSpinner } from '@/components/feedback';
import { AnimatedView, FocusAwareStatusBar } from '@/components/layout';
import { AppText, AppView, Button, Icon } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { Alert, BackHandler } from '@/services/native/native';
import { useLocalSearchParams, useNavigation, useRouter, type Href } from '@/services/navigation';
import { useTripStore } from '@/store';
import { enterFromBelow } from '@/theme/motion';
import { getErrorMessage } from '@/utils/error';
import { formatFare } from '@/utils/format';

import { useRetryPayment } from '../api/use-payment-queries';
import { PaymentRefundsNotice } from '../components/payment-refunds-notice';
import { usePaymentStatus, type PaymentStatusMode } from '../hooks/use-payment-status';
import {
  isOrderPurpose,
  PAYMENT_STATUS_RESULT,
  resolveReturnToPath,
  resolveTargetFor,
} from '../payment-status-meta';
import { openUpiApp, parseUpiAppId, upiAppLabel } from '../upi-intent';

/**
 * After Pay: waits for the server to confirm the payment with Easebuzz (never the app's own word),
 * then shows Paid / Failed / Still waiting, Uber-style, with safe recovery actions.
 */
export function PaymentStatusScreen() {
  const router = useRouter();
  const navigation = useNavigation();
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
    pendingSync?: string;
    switchedToCash?: string;
    returnTo?: string;
  }>();
  const mode: PaymentStatusMode =
    params.mode === 'intent' || params.mode === 'collect' ? params.mode : 'verify';
  const browserDismissed = params.browserDismissed === '1';
  const pendingSync = params.pendingSync === '1';
  const switchedToCash = params.switchedToCash === '1';
  const upiUri = params.upiUri || null;
  const upiApp = parseUpiAppId(params.upiApp);
  const [reopenError, setReopenError] = useState<string | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);
  const retryMutation = useRetryPayment();
  const { phase, payment, now, isSyncing, syncError, errorMessage, checkAgain } = usePaymentStatus(
    params.paymentId ?? '',
    params.orderId || null,
    { mode, pendingSync, switchedToCash },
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

  const done = useCallback(() => {
    if (returnToPath === '/review-booking') {
      const draft = useTripStore.getState().draft;
      if (draft.pickupRegion && draft.dropRegion && draft.selectedVehicleId) {
        const destination: Href = { pathname: returnToPath, params: { reopenPayment: '1' } };
        if (router.canDismiss()) router.dismissTo(destination);
        else router.replace(destination);
        return;
      }
    } else if (returnToPath) {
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
  }, [resolvedOrderId, returnToPath, router, targetFor]);

  const tryAgain = useCallback(() => {
    if (targetFor === 'topup') {
      const reusablePaymentId = payment
        ? payment.state === 'open'
          ? payment.id
          : ''
        : (params.paymentId ?? '');
      router.replace({
        pathname: '/checkout',
        params: {
          for: 'topup',
          amount: displayAmount !== null ? String(displayAmount) : '',
          ...(reusablePaymentId ? { paymentId: reusablePaymentId } : {}),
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
  }, [
    displayAmount,
    done,
    params.paymentId,
    params.returnTo,
    payment,
    resolvedOrderId,
    router,
    targetFor,
  ]);

  const confirmLeaveWhileWaiting = useCallback(() => {
    Alert.alert(t('payment.status.leaveTitle'), t('payment.status.leaveBody'), [
      { text: t('payment.status.keepChecking'), style: 'cancel', onPress: checkAgain },
      ...(canTryAnotherMethod
        ? [{ text: t('payment.status.tryAnotherMethod'), onPress: tryAgain }]
        : []),
      { text: t('payment.status.leaveInBackground'), onPress: done },
    ]);
  }, [canTryAnotherMethod, checkAgain, done, t, tryAgain]);

  useLayoutEffect(() => {
    navigation.setOptions({ gestureEnabled: phase !== 'waiting' });
  }, [navigation, phase]);

  useEffect(() => {
    if (phase !== 'waiting') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      confirmLeaveWhileWaiting();
      return true;
    });
    return () => sub.remove();
  }, [confirmLeaveWhileWaiting, phase]);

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

  const result = phase === 'waiting' ? null : PAYMENT_STATUS_RESULT[phase];
  const waiting = pendingSync
    ? { title: t('payment.status.checkingTitle'), body: t('payment.status.checkingBody') }
    : mode === 'intent'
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
          {payment && payment.refunds.length > 0 ? (
            <PaymentRefundsNotice refunds={payment.refunds} />
          ) : null}
          {phase === 'error' && errorMessage ? (
            <AppText className="mt-2 text-center text-label-sm text-muted">{errorMessage}</AppText>
          ) : null}
          {inlineError ? (
            <AppText className="mt-3 text-center text-label-sm text-danger">{inlineError}</AppText>
          ) : null}
        </AnimatedView>
      </AppView>

      {phase === 'paid' || phase === 'switched_to_cash' ? (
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
          <Button
            label={t('common.back')}
            variant="ghost"
            size="lg"
            onPress={confirmLeaveWhileWaiting}
          />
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

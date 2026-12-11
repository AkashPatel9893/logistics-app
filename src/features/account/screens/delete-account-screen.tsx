import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { AppRefreshControl, AppSpinner } from '@/components/feedback';
import {
  AnimatedView,
  AppKeyboardAwareScrollView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
} from '@/components/layout';
import { AppText, AppView, Button } from '@/components/ui';
import { queryKeys } from '@/constants/query-keys';
import {
  formatRetryWait,
  getRetryAfterSeconds,
  OTP_ERROR_CODES,
  OTP_RESET_COOLDOWN_CODES,
  resolveOtpLength,
} from '@/features/auth';
import { useAppRules } from '@/features/trip';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { useTranslation } from '@/lib/i18n';
import { haptics } from '@/services/native/haptics';
import { Alert, Keyboard } from '@/services/native/native';
import { goBack, useRouter } from '@/services/navigation';
import { signOut, useTripStore } from '@/store';
import { enterFromBelow, useSharedValue } from '@/theme/motion';
import { toApiError } from '@/utils/error';

import { createDeletionIdempotencyKey, type DeletionStatus } from '../api/deletion-api';
import {
  useDeletionStatus,
  useRequestDeletionOtp,
  useScheduleDeletion,
} from '../api/use-deletion-queries';
import { DeletionOtpStep } from '../components/deletion-otp-step';
import { DELETION_REASON_OPTIONS, DeletionReviewStep } from '../components/deletion-review-step';

const RESEND_COOLDOWN_SECONDS = 30;
const MAX_REASON_LENGTH = 500;

function formatScheduledDate(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function DeleteAccountScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const scrollY = useSharedValue(0);

  const appRules = useAppRules();
  const otpLength = resolveOtpLength(appRules.otpLength);

  const statusQuery = useDeletionStatus();
  const requestOtp = useRequestDeletionOtp();
  const scheduleDeletion = useScheduleDeletion();
  const { refreshing, refresh } = usePullToRefresh();

  const [step, setStep] = useState<'review' | 'otp'>('review');
  const [walletAck, setWalletAck] = useState(false);
  const [selectedReasonId, setSelectedReasonId] = useState<string | null>(null);
  const [customReason, setCustomReason] = useState('');
  const [phoneMasked, setPhoneMasked] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [alreadyScheduledFallback, setAlreadyScheduledFallback] = useState(false);

  const idempotencyKeyRef = useRef<string>(createDeletionIdempotencyKey());
  const isCountingDown = secondsLeft > 0;

  useEffect(() => {
    if (!isCountingDown) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isCountingDown]);

  const resetIdempotencyKey = () => {
    idempotencyKeyRef.current = createDeletionIdempotencyKey();
  };

  const resolveReason = (): string | null => {
    if (!selectedReasonId) return null;
    if (selectedReasonId === 'other') {
      const note = customReason.trim();
      return note ? `OTHER: ${note}`.slice(0, MAX_REASON_LENGTH) : 'OTHER';
    }
    const match = DELETION_REASON_OPTIONS.find((opt) => opt.id === selectedReasonId);
    return match ? match.code : null;
  };

  const rawStatus = statusQuery.data;
  const status: DeletionStatus | undefined = rawStatus
    ? alreadyScheduledFallback && rawStatus.state !== 'SCHEDULED'
      ? { ...rawStatus, state: 'SCHEDULED', canDelete: false }
      : rawStatus
    : undefined;
  const isScheduled = status?.state === 'SCHEDULED';
  const canProceedToOtp =
    !isScheduled && Boolean(status?.canDelete) && (!status?.walletAckRequired || walletAck);

  const handleRequestOtp = async () => {
    Keyboard.dismiss();
    try {
      const res = await requestOtp.mutateAsync();
      setPhoneMasked(res.phoneMasked);
      setOtpCode('');
      setOtpError(null);
      setSecondsLeft(RESEND_COOLDOWN_SECONDS);
      resetIdempotencyKey();
      setStep('otp');
    } catch (err) {
      const apiErr = toApiError(err);
      const retryAfter = getRetryAfterSeconds(apiErr);
      if (apiErr.status === 429 || retryAfter !== null) {
        if (retryAfter !== null) setSecondsLeft(retryAfter);
        const waitMsg =
          retryAfter !== null
            ? `Too many OTP requests. Please wait ${formatRetryWait(retryAfter)} and try again.`
            : apiErr.message;
        if (step === 'otp') {
          haptics.error();
          setOtpError(waitMsg);
        } else {
          Alert.alert(t('delete.title'), waitMsg);
        }
        return;
      }
      if (apiErr.code === 'ACCOUNT_DELETION_BLOCKED') {
        void statusQuery.refetch();
      }
      Alert.alert(t('delete.title'), apiErr.message);
    }
  };

  const handleConfirmDeletion = async (codeOverride?: string) => {
    const code = (codeOverride ?? otpCode).trim();
    if (code.length < otpLength || scheduleDeletion.isPending) return;
    Keyboard.dismiss();
    setOtpError(null);
    try {
      const result = await scheduleDeletion.mutateAsync({
        otp: code,
        reason: resolveReason(),
        acknowledgeWalletForfeit: Boolean(status?.walletAckRequired && walletAck),
        idempotencyKey: idempotencyKeyRef.current,
      });
      const dateStr = formatScheduledDate(result.scheduledFor);
      const body = dateStr
        ? t('delete.scheduledBody', { date: dateStr })
        : t('delete.scheduledBodyFallback', { days: result.graceDays });
      // Backend already revoked all sessions; clear local session immediately (no redundant
      // /auth/logout call) so dismissing or pressing Android back can never keep a dead session.
      useTripStore.getState().reset();
      signOut();
      Alert.alert(t('delete.scheduledTitle'), body, [{ text: t('common.done') }], {
        cancelable: false,
      });
    } catch (err) {
      const apiErr = toApiError(err);
      const retryAfter = getRetryAfterSeconds(apiErr);
      if (apiErr.status === 429 || retryAfter !== null) {
        haptics.error();
        if (retryAfter !== null) setSecondsLeft(retryAfter);
        setOtpError(
          retryAfter !== null
            ? `Too many attempts. Please wait ${formatRetryWait(retryAfter)} and try again.`
            : apiErr.message,
        );
        setShakeKey((k) => k + 1);
        return;
      }
      if (
        apiErr.status === 422 ||
        (apiErr.code !== null && OTP_ERROR_CODES.has(apiErr.code)) ||
        apiErr.code?.startsWith('OTP_')
      ) {
        haptics.error();
        setOtpCode('');
        setOtpError(apiErr.message);
        setShakeKey((k) => k + 1);
        resetIdempotencyKey();
        if (apiErr.code !== null && OTP_RESET_COOLDOWN_CODES.has(apiErr.code)) {
          setSecondsLeft(0);
        }
        return;
      }
      if (apiErr.code === 'ACCOUNT_DELETION_ALREADY_SCHEDULED') {
        setOtpCode('');
        setOtpError(null);
        setStep('review');
        await queryClient.invalidateQueries({ queryKey: queryKeys.deletionStatus });
        const refreshed = await statusQuery.refetch();
        if (refreshed.data?.state !== 'SCHEDULED') {
          setAlreadyScheduledFallback(true);
        }
        return;
      }
      if (
        apiErr.code === 'ACCOUNT_DELETION_BLOCKED' ||
        apiErr.code === 'WALLET_BALANCE_ACK_REQUIRED'
      ) {
        void statusQuery.refetch();
        setStep('review');
      }
      Alert.alert(t('delete.title'), apiErr.message);
    }
  };

  const handleBack = () => {
    if (step === 'otp') {
      setStep('review');
      setOtpError(null);
      return;
    }
    goBack(router);
  };

  const handleSignOutScheduled = () => {
    useTripStore.getState().reset();
    signOut();
  };

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar title={t('delete.title')} scrollY={scrollY} onBack={handleBack} />

      <AppKeyboardAwareScrollView
        bottomOffset={120}
        onScroll={(event) => scrollY.set(event.nativeEvent.contentOffset.y)}
        scrollEventThrottle={16}
        refreshControl={
          step === 'review' ? (
            <AppRefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh(() => statusQuery.refetch())}
            />
          ) : undefined
        }
        className="flex-1"
        contentContainerClassName="px-5 pb-8 pt-1"
      >
        <LargeTitle title={t('delete.title')} />

        {step === 'review' ? (
          <AnimatedView entering={enterFromBelow(0)} className="mt-2">
            <AppText className="mb-5 text-paragraph-sm text-muted">{t('delete.subtitle')}</AppText>

            {statusQuery.isLoading ? (
              <AppView center className="py-16">
                <AppSpinner tone="brand" />
              </AppView>
            ) : statusQuery.isError || !status ? (
              <AppView className="rounded-3xl border border-border/60 bg-surface p-5 shadow-card-subtle">
                <AppText className="text-paragraph-sm text-muted">{t('delete.loadError')}</AppText>
                <Button
                  label={t('common.tryAgain')}
                  variant="secondary"
                  size="sm"
                  onPress={() => void statusQuery.refetch()}
                  className="mt-4 self-start"
                />
              </AppView>
            ) : (
              <DeletionReviewStep
                status={status}
                walletAck={walletAck}
                onToggleWalletAck={() => {
                  setWalletAck((v) => !v);
                  resetIdempotencyKey();
                }}
                selectedReasonId={selectedReasonId}
                onSelectReasonId={(id) => {
                  setSelectedReasonId(id);
                  resetIdempotencyKey();
                }}
                customReason={customReason}
                onChangeCustomReason={(val) => {
                  setCustomReason(val);
                  resetIdempotencyKey();
                }}
                onRecheck={() => void statusQuery.refetch()}
                isRechecking={statusQuery.isFetching}
                onOpenOrders={() => router.replace('/orders')}
                onOpenWallet={() => router.push('/wallet')}
              />
            )}
          </AnimatedView>
        ) : (
          <AnimatedView entering={enterFromBelow(0)} className="mt-5">
            <DeletionOtpStep
              phoneMasked={phoneMasked}
              otpLength={otpLength}
              code={otpCode}
              onChangeCode={(next) => {
                setOtpCode(next.slice(0, otpLength));
                if (otpError) setOtpError(null);
                resetIdempotencyKey();
              }}
              onComplete={(completed) => void handleConfirmDeletion(completed)}
              error={otpError}
              shakeKey={shakeKey}
              secondsLeft={secondsLeft}
              isResending={requestOtp.isPending}
              onResend={() => void handleRequestOtp()}
            />
          </AnimatedView>
        )}
      </AppKeyboardAwareScrollView>

      <AppView className="border-t border-divider bg-surface px-5 pb-safe-offset-3 pt-3">
        {step === 'review' ? (
          isScheduled ? (
            <Button
              label={t('account.logout')}
              variant="secondary"
              size="lg"
              onPress={handleSignOutScheduled}
            />
          ) : (
            <Button
              label={t('delete.continueCta')}
              variant="destructive"
              size="lg"
              disabled={!canProceedToOtp}
              loading={requestOtp.isPending}
              onPress={() => void handleRequestOtp()}
            />
          )
        ) : (
          <Button
            label={t('delete.confirmCta')}
            variant="destructive"
            size="lg"
            disabled={otpCode.length < otpLength}
            loading={scheduleDeletion.isPending}
            onPress={() => void handleConfirmDeletion()}
          />
        )}
      </AppView>
    </AppView>
  );
}

import { useEffect, useRef, useState } from 'react';

import { AppRefreshControl, AppSpinner } from '@/components/feedback';
import {
  AnimatedView,
  AppKeyboardAwareScrollView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
} from '@/components/layout';
import { AppText, AppView, Button } from '@/components/ui';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { useTranslation } from '@/lib/i18n';
import { haptics } from '@/services/native/haptics';
import { Alert, Keyboard } from '@/services/native/native';
import { goBack, useRouter } from '@/services/navigation';
import { logOut, useTripStore } from '@/store';
import { enterFromBelow, useSharedValue } from '@/theme/motion';
import { toApiError } from '@/utils/error';

import { createDeletionIdempotencyKey } from '../api/deletion-api';
import {
  useDeletionStatus,
  useRequestDeletionOtp,
  useScheduleDeletion,
} from '../api/use-deletion-queries';
import { DeletionOtpStep } from '../components/deletion-otp-step';
import { DELETION_REASON_OPTIONS, DeletionReviewStep } from '../components/deletion-review-step';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 30;

function formatScheduledDate(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function DeleteAccountScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const scrollY = useSharedValue(0);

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
    if (selectedReasonId === 'other') return customReason.trim() || 'Other';
    const match = DELETION_REASON_OPTIONS.find((opt) => opt.id === selectedReasonId);
    return match ? t(match.labelKey) : null;
  };

  const status = statusQuery.data;
  const canProceedToOtp = Boolean(status?.canDelete) && (!status?.walletAckRequired || walletAck);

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
      if (apiErr.code === 'ACCOUNT_DELETION_BLOCKED') {
        void statusQuery.refetch();
      }
      Alert.alert(t('delete.title'), apiErr.message);
    }
  };

  const handleConfirmDeletion = async (codeOverride?: string) => {
    const code = (codeOverride ?? otpCode).trim();
    if (code.length < OTP_LENGTH || scheduleDeletion.isPending) return;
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
      Alert.alert(t('delete.scheduledTitle'), body, [
        {
          text: t('common.done'),
          onPress: () => {
            useTripStore.getState().reset();
            logOut();
          },
        },
      ]);
    } catch (err) {
      const apiErr = toApiError(err);
      if (apiErr.status === 422 || apiErr.code?.startsWith('OTP_')) {
        haptics.error();
        setOtpError(apiErr.message);
        setShakeKey((k) => k + 1);
        resetIdempotencyKey();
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
              otpLength={OTP_LENGTH}
              code={otpCode}
              onChangeCode={(next) => {
                setOtpCode(next);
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
          <Button
            label={t('delete.continueCta')}
            variant="destructive"
            size="lg"
            disabled={!canProceedToOtp}
            loading={requestOtp.isPending}
            onPress={() => void handleRequestOtp()}
          />
        ) : (
          <Button
            label={t('delete.confirmCta')}
            variant="destructive"
            size="lg"
            disabled={otpCode.length < OTP_LENGTH}
            loading={scheduleDeletion.isPending}
            onPress={() => void handleConfirmDeletion()}
          />
        )}
      </AppView>
    </AppView>
  );
}

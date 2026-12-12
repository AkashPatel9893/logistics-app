import { AnimatedView } from '@/components/layout';
import { AppPressable, AppText, AppView, OtpInput } from '@/components/ui';
import { formatCountdownMmSs } from '@/features/auth';
import { useTranslation } from '@/lib/i18n';
import { haptics } from '@/services/native/haptics';
import { FadeIn, FadeOut } from '@/theme/motion';

export interface DeletionOtpStepProps {
  phoneMasked: string;
  otpLength: number;
  code: string;
  onChangeCode: (value: string) => void;
  onComplete: (code: string) => void;
  error: string | null;
  shakeKey: number;
  secondsLeft: number;
  isResending: boolean;
  onResend: () => void;
}

export function DeletionOtpStep({
  phoneMasked,
  otpLength,
  code,
  onChangeCode,
  onComplete,
  error,
  shakeKey,
  secondsLeft,
  isResending,
  onResend,
}: DeletionOtpStepProps) {
  const { t } = useTranslation();
  const countdownLabel =
    secondsLeft < 60
      ? t('otp.resendIn', { seconds: String(secondsLeft).padStart(2, '0') })
      : t('otp.resendInMmSs', { time: formatCountdownMmSs(secondsLeft) });

  return (
    <AppView>
      <AppText className="text-heading-sm font-bold tracking-tight text-foreground">
        {t('delete.otpTitle')}
      </AppText>
      <AppText className="mt-2 text-paragraph-sm text-muted">
        {t('delete.otpSubtitle', { length: otpLength, phone: phoneMasked })}
      </AppText>

      <AppView className="mt-6">
        <OtpInput
          length={otpLength}
          value={code}
          onChange={onChangeCode}
          onComplete={onComplete}
          hasError={error !== null}
          shakeKey={shakeKey}
        />

        <AppView className="mt-2 min-h-6 justify-center">
          {error ? (
            <AnimatedView entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)}>
              <AppText className="text-label-sm font-medium text-danger">{error}</AppText>
            </AnimatedView>
          ) : null}
        </AppView>

        <AppView className="mt-4">
          {secondsLeft > 0 ? (
            <AppText className="py-1 text-label-sm font-medium tabular-nums text-muted">
              {countdownLabel}
            </AppText>
          ) : (
            <AppPressable
              onPress={() => {
                haptics.tap();
                onResend();
              }}
              disabled={isResending}
              accessibilityRole="button"
              accessibilityLabel={t('otp.resend')}
              className="self-start py-1"
            >
              <AppText className="text-label-sm font-semibold text-brand">
                {isResending ? t('otp.sending') : t('otp.resend')}
              </AppText>
            </AppPressable>
          )}
        </AppView>
      </AppView>
    </AppView>
  );
}

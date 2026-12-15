import { useState } from 'react';

import { LanguagePill, LanguageSheet } from '@/components/feedback';
import {
  AnimatedView,
  AppKeyboardAvoidingView,
  AppScrollView,
  FocusAwareStatusBar,
  useAppSafeAreaInsets,
} from '@/components/layout';
import { AppPressable, AppText, AppView, OtpInput } from '@/components/ui';
import { useChangeLanguage } from '@/hooks/use-change-language';
import { useTranslation } from '@/lib/i18n';
import { haptics } from '@/services/native/haptics';
import { enterFromBelow, FadeIn, FadeOut } from '@/theme/motion';

import { AuthStepFooter } from '../components/auth-step-footer';
import { useOtpVerification } from '../hooks/use-otp-verification';
import { formatCountdownMmSs } from '../otp-helpers';

interface ResendCodeProps {
  secondsLeft: number;
  isResending: boolean;
  onResend: () => void;
}

function ResendCode({ secondsLeft, isResending, onResend }: ResendCodeProps) {
  const { t } = useTranslation();

  const countdownLabel =
    secondsLeft < 60
      ? t('otp.resendIn', { seconds: String(secondsLeft).padStart(2, '0') })
      : `Resend code via SMS in ${formatCountdownMmSs(secondsLeft)}`;

  return (
    <AppView className="mt-5">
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
  );
}

export function OtpVerificationScreen() {
  const otp = useOtpVerification();
  const insets = useAppSafeAreaInsets();
  const { t } = useTranslation();
  const changeLanguage = useChangeLanguage();
  const [langSheetOpen, setLangSheetOpen] = useState(false);
  const hasError = otp.validationError !== null;
  const formattedPhone = `+91 ${otp.phone.slice(0, 5)} ${otp.phone.slice(5)}`;

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <AppView row className="items-center justify-end px-6 pt-3">
        <LanguagePill onPress={() => setLangSheetOpen(true)} />
      </AppView>
      <AppKeyboardAvoidingView className="flex-1" keyboardVerticalOffset={-insets.bottom}>
        <AppScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="flex-grow px-6 pt-4 pb-6"
        >
          <AnimatedView entering={enterFromBelow(0)}>
            <AppText
              accessibilityRole="header"
              className="text-heading-sm font-bold tracking-tight text-foreground"
            >
              {t('otp.title')}
            </AppText>
            <AppText className="mt-2 text-paragraph-sm text-muted">
              {t('otp.subtitle', { length: otp.otpLength })}
              <AppText className="text-paragraph-sm font-semibold text-foreground">
                {formattedPhone}
              </AppText>
              .
            </AppText>
          </AnimatedView>

          <AnimatedView entering={enterFromBelow(1)} className="mt-6">
            <OtpInput
              length={otp.otpLength}
              value={otp.code}
              onChange={otp.handleCodeChange}
              onComplete={otp.handleVerify}
              hasError={hasError}
              shakeKey={otp.shakeKey}
            />

            <AppView className="mt-2 min-h-6 justify-center">
              {otp.validationError ? (
                <AnimatedView entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)}>
                  <AppText className="text-label-sm font-medium text-error">
                    {otp.validationError}
                  </AppText>
                </AnimatedView>
              ) : null}
            </AppView>

            <ResendCode
              secondsLeft={otp.secondsLeft}
              isResending={otp.isResending}
              onResend={otp.handleResend}
            />
          </AnimatedView>
        </AppScrollView>

        <AuthStepFooter
          onBack={otp.navigateBack}
          backAccessibilityLabel={t('common.back')}
          nextLabel={t('welcome.next')}
          onNext={() => otp.handleVerify()}
          nextDisabled={otp.code.length < otp.otpLength}
          loading={otp.isVerifying}
        />
      </AppKeyboardAvoidingView>

      <LanguageSheet
        visible={langSheetOpen}
        onClose={() => setLangSheetOpen(false)}
        onSelectLanguage={changeLanguage}
      />
    </AppView>
  );
}

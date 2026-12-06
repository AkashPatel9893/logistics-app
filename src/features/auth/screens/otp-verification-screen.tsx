import {
  AnimatedView,
  AppKeyboardAvoidingView,
  AppScrollView,
  FocusAwareStatusBar,
} from '@/components/layout';
import { AppPressable, AppText, AppView, OtpInput } from '@/components/ui';
import { haptics } from '@/services/native/haptics';
import { enterFromBelow, FadeIn, FadeOut } from '@/theme/motion';

import { AuthStepFooter } from '../components/auth-step-footer';
import { useOtpVerification } from '../hooks/use-otp-verification';

interface ResendCodeProps {
  secondsLeft: number;
  isResending: boolean;
  onResend: () => void;
}

function ResendCode({ secondsLeft, isResending, onResend }: ResendCodeProps) {
  return (
    <AppView className="mt-5">
      {secondsLeft > 0 ? (
        <AppText className="text-[13px] font-medium tabular-nums text-muted">
          Resend code via SMS in 00:{String(secondsLeft).padStart(2, '0')}
        </AppText>
      ) : (
        <AppPressable
          onPress={() => {
            haptics.tap();
            onResend();
          }}
          disabled={isResending}
          accessibilityRole="button"
          accessibilityLabel="Resend code via SMS"
          className="self-start py-1"
        >
          <AppText className="text-[14px] font-semibold text-brand">
            {isResending ? 'Sending code...' : 'Resend code via SMS'}
          </AppText>
        </AppPressable>
      )}
    </AppView>
  );
}

export function OtpVerificationScreen() {
  const otp = useOtpVerification();
  const hasError = otp.validationError !== null;
  const formattedPhone = `+91 ${otp.phone.slice(0, 5)} ${otp.phone.slice(5)}`;

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <AppKeyboardAvoidingView className="flex-1 pb-safe">
        <AppScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="flex-grow px-6 pt-8 pb-6"
        >
          <AnimatedView entering={enterFromBelow(0)}>
            <AppText
              accessibilityRole="header"
              className="text-[24px] font-bold leading-8 tracking-tight text-foreground"
            >
              Verify your phone number
            </AppText>
            <AppText className="mt-2 text-[14px] leading-5 text-muted">
              {`Enter the ${otp.otpLength}-digit code sent to you at `}
              <AppText className="font-semibold text-foreground">{formattedPhone}</AppText>.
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

            <AppView className="mt-2 min-h-[20px] justify-center">
              {otp.validationError ? (
                <AnimatedView entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)}>
                  <AppText className="text-[13px] font-medium text-error">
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
          backAccessibilityLabel="Edit mobile number"
          nextLabel="Next"
          onNext={() => otp.handleVerify()}
          nextDisabled={otp.code.length < otp.otpLength}
          loading={otp.isVerifying}
        />
      </AppKeyboardAvoidingView>
    </AppView>
  );
}

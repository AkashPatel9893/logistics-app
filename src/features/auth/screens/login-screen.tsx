import { useCallback } from 'react';

import {
  AnimatedView,
  AppKeyboardAvoidingView,
  AppScrollView,
  FocusAwareStatusBar,
} from '@/components/layout';
import { AppText, AppView, TextField } from '@/components/ui';
import { useRouter } from '@/services/navigation';
import { enterFromBelow } from '@/theme/motion';

import { AuthStepFooter } from '../components/auth-step-footer';
import { LoginHero } from '../components/login-hero';
import { useLoginForm } from '../hooks/use-login-form';

export function LoginScreen() {
  const form = useLoginForm();
  const router = useRouter();

  const handleBackToWelcome = useCallback(() => {
    router.replace('/welcome');
  }, [router]);

  return (
    <AppView className="flex-1 bg-background">
      <FocusAwareStatusBar style="light" />
      <AppKeyboardAvoidingView className="flex-1 pb-safe">
        <AppScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="flex-grow pb-6"
        >
          <LoginHero />

          <AnimatedView
            entering={enterFromBelow(0)}
            className="z-20 mx-4 -mt-8 rounded-3xl border border-border/70 bg-surface p-5 shadow-hero-card"
          >
            <AppText
              accessibilityRole="header"
              className="text-[24px] font-bold leading-8 tracking-tight text-foreground"
            >
              Enter your mobile number
            </AppText>
            <AppText className="mt-1 text-[14px] leading-5 text-muted">
              We’ll text you a code to sign in.
            </AppText>

            <AppView className="mt-5">
              <AppView row className="items-start gap-2.5">
                <AppView
                  row
                  center
                  className="h-[52px] gap-1.5 rounded-xl border border-border bg-surface-muted px-3.5"
                >
                  <AppText className="text-[16px]">🇮🇳</AppText>
                  <AppText className="text-[15px] font-semibold text-foreground">+91</AppText>
                </AppView>

                <AppView className="flex-1">
                  <TextField
                    variant="outlined"
                    value={form.phone}
                    onChangeText={form.handlePhoneChange}
                    placeholder="Mobile number"
                    accessibilityLabel="Mobile number"
                    keyboardType="number-pad"
                    textContentType="telephoneNumber"
                    autoComplete="tel"
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={form.handleContinue}
                    error={form.validationError ?? undefined}
                    inputClassName="text-[16px]"
                  />
                </AppView>
              </AppView>

              <AppText className="mt-5 text-[13px] leading-5 text-muted">
                By proceeding, you consent to receive SMS messages from Ryno for verification and
                delivery updates. Standard messaging rates may apply.
              </AppText>
            </AppView>
          </AnimatedView>
        </AppScrollView>

        <AuthStepFooter
          onBack={handleBackToWelcome}
          backAccessibilityLabel="Back to introduction"
          nextLabel="Next"
          onNext={form.handleContinue}
          nextDisabled={!form.isPhoneValid}
          loading={form.isLoading}
        />
      </AppKeyboardAvoidingView>
    </AppView>
  );
}

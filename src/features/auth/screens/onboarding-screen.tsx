import { useState } from 'react';

import {
  AnimatedView,
  AppKeyboardAvoidingView,
  AppScrollView,
  FocusAwareStatusBar,
} from '@/components/layout';
import { AppText, AppView, Icon, TextField } from '@/components/ui';
import { haptics } from '@/services/native/haptics';
import { useRouter } from '@/services/navigation';
import { enterFromBelow } from '@/theme/motion';

import { AgeConfirmationCheckbox } from '../components/age-confirmation-checkbox';
import { AuthStepFooter } from '../components/auth-step-footer';
import { useOnboardingForm } from '../hooks/use-onboarding-form';

type OnboardingStep = 'name' | 'terms';

export function OnboardingScreen() {
  const router = useRouter();
  const form = useOnboardingForm();
  const [step, setStep] = useState<OnboardingStep>('name');

  const openLegal = (doc: 'terms' | 'privacy') => {
    haptics.tap();
    router.push({ pathname: '/legal', params: { doc } });
  };

  const isNameValid = form.name.trim().length >= 2;
  const formattedPhone = `+91 ${form.phone.slice(0, 5)} ${form.phone.slice(5)}`;

  const handleNextFromName = () => {
    if (!isNameValid) return;
    setStep('terms');
  };

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <AppKeyboardAvoidingView className="flex-1 pb-safe">
        <AppScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="flex-grow px-6 pt-8 pb-6"
        >
          {step === 'name' ? (
            <AnimatedView key="name-step" entering={enterFromBelow(0)}>
              <AppText
                accessibilityRole="header"
                className="text-[24px] font-bold leading-8 tracking-tight text-foreground"
              >
                {"What's your name?"}
              </AppText>
              <AppText className="mt-2 text-[14px] leading-5 text-muted">
                Let us know how to address you and coordinate your pickups and deliveries.
              </AppText>

              <AppView className="mt-6">
                <TextField
                  variant="outlined"
                  value={form.name}
                  onChangeText={form.handleNameChange}
                  placeholder="Enter your full name"
                  accessibilityLabel="Full name"
                  autoCapitalize="words"
                  autoComplete="name"
                  autoCorrect={false}
                  autoFocus
                  returnKeyType="next"
                  onSubmitEditing={handleNextFromName}
                  error={form.validationErrors.name}
                  inputClassName="text-[16px]"
                />
              </AppView>
            </AnimatedView>
          ) : (
            <AnimatedView key="terms-step" entering={enterFromBelow(0)}>
              <AppView center className="mb-5 size-14 rounded-2xl bg-brand-soft">
                <Icon name="file-text" size={26} tone="brand" />
              </AppView>

              <AppText
                accessibilityRole="header"
                className="text-[24px] font-bold leading-8 tracking-tight text-foreground"
              >
                {"Review Ryno's Terms & Privacy Notice"}
              </AppText>

              <AppView
                row
                className="mt-4 items-center gap-2 self-start rounded-full border border-border bg-surface-muted px-3.5 py-1.5"
              >
                <Icon name="phone" size={14} tone="icon-subtle" />
                <AppText className="text-[13px] font-semibold text-foreground-secondary">
                  {formattedPhone}
                </AppText>
              </AppView>

              <AppView className="mt-6 rounded-2xl border border-border bg-surface p-4">
                <AgeConfirmationCheckbox
                  checked={form.isAdultConfirmed}
                  onToggle={form.toggleAdultConfirmed}
                />
                <AppText className="mt-3 text-[12px] leading-5 text-muted">
                  By checking the box, you confirm you are at least 18 years of age, agree to
                  Ryno&apos;s{' '}
                  <AppText
                    onPress={() => openLegal('terms')}
                    accessibilityRole="link"
                    className="font-semibold text-brand underline"
                  >
                    Terms of Service
                  </AppText>
                  , and acknowledge our{' '}
                  <AppText
                    onPress={() => openLegal('privacy')}
                    accessibilityRole="link"
                    className="font-semibold text-brand underline"
                  >
                    Privacy Policy
                  </AppText>
                  .
                </AppText>
              </AppView>
            </AnimatedView>
          )}
        </AppScrollView>

        {step === 'name' ? (
          <AuthStepFooter
            onBack={form.handleSignOut}
            backAccessibilityLabel="Switch account"
            nextLabel="Next"
            onNext={handleNextFromName}
            nextDisabled={!isNameValid}
          />
        ) : (
          <AuthStepFooter
            onBack={() => setStep('name')}
            backAccessibilityLabel="Back to name"
            nextLabel="Continue"
            onNext={form.handleSubmit}
            nextDisabled={!form.isFormValid}
            loading={form.isLoading}
          />
        )}
      </AppKeyboardAvoidingView>
    </AppView>
  );
}

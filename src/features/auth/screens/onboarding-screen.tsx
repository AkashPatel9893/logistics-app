import { useState } from 'react';

import {
  AnimatedView,
  AppKeyboardAvoidingView,
  AppScrollView,
  FocusAwareStatusBar,
  useAppSafeAreaInsets,
} from '@/components/layout';
import { AppPressable, AppText, AppView, TextField } from '@/components/ui';
import { haptics } from '@/services/native/haptics';
import { enterFromBelow } from '@/theme/motion';

import { AuthStepFooter } from '../components/auth-step-footer';
import { TermsAgreementCheckbox } from '../components/terms-agreement-checkbox';
import { useOpenLegal } from '../hooks/use-open-legal';
import { useOnboardingForm } from '../hooks/use-onboarding-form';

/**
 * New accounts give their name, then Continue saves the profile. The terms (with the 18+ point)
 * are agreed on the phone screen; the checkbox only shows here if that agreement is missing, e.g.
 * a session from an older build.
 */
export function OnboardingScreen() {
  const openLegal = useOpenLegal();
  const form = useOnboardingForm();
  const insets = useAppSafeAreaInsets();
  const [needsTerms] = useState(() => !form.isAdultConfirmed);

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <AppKeyboardAvoidingView className="flex-1" keyboardVerticalOffset={-insets.bottom}>
        <AppScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="flex-grow px-6 pt-8 pb-6"
        >
          <AnimatedView entering={enterFromBelow(0)}>
            <AppText
              accessibilityRole="header"
              className="text-heading-sm font-bold tracking-tight text-foreground"
            >
              {"What's your name?"}
            </AppText>
            <AppText className="mt-2 text-paragraph-sm text-muted">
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
                returnKeyType="done"
                onSubmitEditing={form.handleSubmit}
                error={form.validationErrors.name}
                inputClassName="text-label-md"
              />
            </AppView>

            {form.showReferral ? (
              <AnimatedView entering={enterFromBelow(0)} className="mt-4">
                <TextField
                  variant="outlined"
                  value={form.referralCode}
                  onChangeText={form.handleReferralChange}
                  placeholder="Referral code (optional)"
                  accessibilityLabel="Referral code, optional"
                  autoCapitalize="characters"
                  autoComplete="off"
                  autoCorrect={false}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={form.handleSubmit}
                  inputClassName={
                    form.referralCode.length > 0 ? 'text-label-md tracking-[2px]' : 'text-label-md'
                  }
                />
              </AnimatedView>
            ) : (
              <AppPressable
                onPress={form.openReferral}
                hitSlop={8}
                accessibilityRole="button"
                className="mt-4 self-start py-1"
              >
                <AppText className="text-label-md font-medium text-foreground underline">
                  Have a referral code?
                </AppText>
              </AppPressable>
            )}

            {needsTerms ? (
              <TermsAgreementCheckbox
                className="mt-6"
                checked={form.isAdultConfirmed}
                onToggle={() => {
                  haptics.tap();
                  form.toggleAdultConfirmed();
                }}
                onOpenTerms={() => openLegal('terms')}
                onOpenPrivacy={() => openLegal('privacy')}
              />
            ) : null}
          </AnimatedView>
        </AppScrollView>

        <AuthStepFooter
          onBack={form.handleSignOut}
          backAccessibilityLabel="Switch account"
          nextLabel={needsTerms ? 'Agree & Continue' : 'Continue'}
          onNext={form.handleSubmit}
          nextDisabled={!form.isFormValid}
          loading={form.isLoading}
        />
      </AppKeyboardAvoidingView>
    </AppView>
  );
}

import { useState } from 'react';

import {
  AnimatedView,
  AppKeyboardAvoidingView,
  AppScrollView,
  FocusAwareStatusBar,
} from '@/components/layout';
import { AppText, AppView, TextField } from '@/components/ui';
import { haptics } from '@/services/native/haptics';
import { useRouter } from '@/services/navigation';
import { openWebsitePage } from '@/services/navigation/website';
import { enterFromBelow } from '@/theme/motion';

import { AuthStepFooter } from '../components/auth-step-footer';
import { TermsAgreementCheckbox } from '../components/terms-agreement-checkbox';
import { useOnboardingForm } from '../hooks/use-onboarding-form';

/**
 * New accounts give their name, then Continue saves the profile. The terms (with the 18+ point)
 * are agreed on the phone screen; the checkbox only shows here if that agreement is missing, e.g.
 * a session from an older build.
 */
export function OnboardingScreen() {
  const router = useRouter();
  const form = useOnboardingForm();
  const [needsTerms] = useState(() => !form.isAdultConfirmed);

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
                returnKeyType="done"
                onSubmitEditing={form.handleSubmit}
                error={form.validationErrors.name}
                inputClassName="text-[16px]"
              />
            </AppView>

            {needsTerms ? (
              <TermsAgreementCheckbox
                className="mt-6"
                checked={form.isAdultConfirmed}
                onToggle={() => {
                  haptics.tap();
                  form.toggleAdultConfirmed();
                }}
                onOpenTerms={() => {
                  // The website's Terms page; the app's own summary when no website is set.
                  if (!openWebsitePage('terms'))
                    router.push({ pathname: '/legal', params: { doc: 'terms' } });
                }}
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

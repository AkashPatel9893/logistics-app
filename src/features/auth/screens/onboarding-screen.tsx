import { useState } from 'react';

import { LanguagePill, LanguageSheet } from '@/components/feedback';
import {
  AnimatedView,
  AppKeyboardAvoidingView,
  AppScrollView,
  FocusAwareStatusBar,
  useAppSafeAreaInsets,
} from '@/components/layout';
import { AppPressable, AppText, AppView, TextField } from '@/components/ui';
import { useChangeLanguage } from '@/hooks/use-change-language';
import { useTranslation } from '@/lib/i18n';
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
  const { t } = useTranslation();
  const changeLanguage = useChangeLanguage();
  const [langSheetOpen, setLangSheetOpen] = useState(false);
  const [needsTerms] = useState(() => !form.isAdultConfirmed);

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
              {t('onboarding.title')}
            </AppText>
            <AppText className="mt-2 text-paragraph-sm text-muted">
              {t('onboarding.subtitle')}
            </AppText>

            <AppView className="mt-6">
              <TextField
                variant="outlined"
                value={form.name}
                onChangeText={form.handleNameChange}
                placeholder={t('onboarding.namePlaceholder')}
                accessibilityLabel={t('onboarding.namePlaceholder')}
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
                  placeholder={t('onboarding.referralPlaceholder')}
                  accessibilityLabel={t('onboarding.referralPlaceholder')}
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
                  {t('onboarding.haveReferral')}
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
          backAccessibilityLabel={t('common.back')}
          nextLabel={needsTerms ? t('login.agreeContinue') : t('onboarding.continue')}
          onNext={form.handleSubmit}
          nextDisabled={!form.isFormValid}
          loading={form.isLoading}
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

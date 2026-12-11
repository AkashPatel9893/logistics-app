import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';

import { LanguagePill, LanguageSheet } from '@/components/feedback';
import {
  AnimatedView,
  AppKeyboardAvoidingView,
  AppScrollView,
  FocusAwareStatusBar,
  useAppSafeAreaInsets,
} from '@/components/layout';
import { AppText, AppView, TextField } from '@/components/ui';
import { useChangeLanguage } from '@/hooks/use-change-language';
import { useKeyboardHeight } from '@/hooks/use-keyboard-height';
import { useTranslation } from '@/lib/i18n';
import { haptics } from '@/services/native/haptics';
import { useRouter } from '@/services/navigation';
import { enterFromBelow } from '@/theme/motion';

import { AuthStepFooter } from '../components/auth-step-footer';
import { LoginHero } from '../components/login-hero';
import { TermsAgreementCheckbox } from '../components/terms-agreement-checkbox';
import { useOpenLegal } from '../hooks/use-open-legal';
import { useLoginForm } from '../hooks/use-login-form';

export function LoginScreen() {
  const form = useLoginForm();
  const router = useRouter();
  const openLegal = useOpenLegal();
  const insets = useAppSafeAreaInsets();
  const { t } = useTranslation();
  const changeLanguage = useChangeLanguage();
  const [langSheetOpen, setLangSheetOpen] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof AppScrollView>>(null);
  const keyboardHeight = useKeyboardHeight();

  // When the keyboard is open, keep the card's bottom in view, so the number field isn't left
  // behind the terms footer on small phones or with large text. Runs again once the scroll
  // area has shrunk for the keyboard (onLayout), which on iOS happens after the keyboard event.
  const revealField = useCallback(() => {
    if (keyboardHeight > 0) scrollRef.current?.scrollToEnd({ animated: true });
  }, [keyboardHeight]);
  useEffect(() => {
    const timer = setTimeout(revealField, 300);
    return () => clearTimeout(timer);
  }, [revealField]);

  const handleBackToWelcome = useCallback(() => {
    router.replace('/welcome');
  }, [router]);

  return (
    <AppView className="flex-1 bg-background">
      <FocusAwareStatusBar style="light" />
      {/* Orange behind the status bar, so the hero never slides under the clock when the
          keyboard pushes the page up (small phones). */}
      <AppView
        pointerEvents="none"
        style={{ height: insets.top }}
        className="absolute inset-x-0 top-0 z-30 bg-brand"
      />
      <AppKeyboardAvoidingView className="flex-1" keyboardVerticalOffset={-insets.bottom}>
        <AppScrollView
          ref={scrollRef}
          onLayout={revealField}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="flex-grow pb-6"
        >
          <LoginHero
            rightAction={<LanguagePill tone="onBrand" onPress={() => setLangSheetOpen(true)} />}
          />

          <AnimatedView
            entering={enterFromBelow(0)}
            className="z-20 mx-4 -mt-8 rounded-3xl border border-border/70 bg-surface p-5 shadow-hero-card"
          >
            <AppText
              accessibilityRole="header"
              className="text-heading-sm font-bold tracking-tight text-foreground"
            >
              {t('login.title')}
            </AppText>
            <AppText className="mt-1 text-paragraph-sm text-muted">{t('login.subtitle')}</AppText>

            <AppView className="mt-5">
              <AppView row className="items-start gap-2.5">
                <AppView
                  row
                  center
                  className="min-h-14 gap-1.5 rounded-2xl border border-border bg-surface-muted px-3.5 py-2"
                >
                  <AppText allowFontScaling={false} className="text-label-md">
                    🇮🇳
                  </AppText>
                  <AppText className="text-label-md font-semibold text-foreground">+91</AppText>
                </AppView>

                <AppView className="flex-1">
                  <TextField
                    variant="outlined"
                    value={form.phone}
                    onChangeText={form.handlePhoneChange}
                    placeholder={t('login.mobilePlaceholder')}
                    accessibilityLabel={t('login.mobilePlaceholder')}
                    keyboardType="number-pad"
                    textContentType="telephoneNumber"
                    autoComplete="tel"
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={form.handleContinue}
                    error={form.validationError ?? undefined}
                    inputClassName="text-label-md"
                  />
                </AppView>
              </AppView>

              <AppText className="mt-5 text-paragraph-sm text-muted">
                {t('login.smsConsent')}
              </AppText>
            </AppView>
          </AnimatedView>
        </AppScrollView>

        {/* The terms as a bottom section, not a screen of their own: tick, then Agree & Continue. */}
        <AppView className="border-t border-divider bg-surface pt-4">
          <TermsAgreementCheckbox
            className="px-6"
            checked={form.termsAgreed}
            onToggle={() => {
              haptics.tap();
              form.toggleTermsAgreed();
            }}
            onOpenTerms={() => openLegal('terms')}
            onOpenPrivacy={() => openLegal('privacy')}
          />
          <AuthStepFooter
            onBack={handleBackToWelcome}
            backAccessibilityLabel={t('common.back')}
            nextLabel={t('login.agreeContinue')}
            onNext={form.handleContinue}
            nextDisabled={!form.isPhoneValid || !form.termsAgreed}
            loading={form.isLoading}
          />
        </AppView>
      </AppKeyboardAvoidingView>

      <LanguageSheet
        visible={langSheetOpen}
        onClose={() => setLangSheetOpen(false)}
        onSelectLanguage={changeLanguage}
      />
    </AppView>
  );
}

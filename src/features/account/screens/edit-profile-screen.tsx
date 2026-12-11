import { useState } from 'react';

import {
  AnimatedView,
  AppKeyboardAwareScrollView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
} from '@/components/layout';
import { AppText, AppView, Button, TextField } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { isValidGstin, loadSavedGstin, normalizeGstin, saveGstin } from '@/services/gstin-storage';
import { useLocalSearchParams } from '@/services/navigation';
import { enterFromBelow, useSharedValue } from '@/theme/motion';

import { EmailVerification } from '../components/email-verification';
import { useEditProfileForm } from '../hooks/use-edit-profile-form';

export function EditProfileScreen() {
  const { t } = useTranslation();
  const form = useEditProfileForm();
  const [savedGstin, setSavedGstin] = useState<string>(loadSavedGstin() ?? '');
  const [gstinInput, setGstinInput] = useState<string>(savedGstin);
  const normalizedGstin = normalizeGstin(gstinInput);
  const gstinChanged = normalizedGstin !== savedGstin;
  const gstinValid = normalizedGstin.length === 0 || isValidGstin(normalizedGstin);
  // "Add your email" on Account opens this page with focus=email.
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const scrollY = useSharedValue(0);

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar
        title={t('account.editProfile')}
        scrollY={scrollY}
        onBack={form.navigateBack}
      />
      <AppKeyboardAwareScrollView
        bottomOffset={120}
        // This scroll view keeps the focused field above the keyboard, so the title follows its
        // scroll events instead of `LargeTitleScrollView`.
        onScroll={(event) => scrollY.set(event.nativeEvent.contentOffset.y)}
        scrollEventThrottle={16}
        className="flex-1"
        contentContainerClassName="px-5 pb-safe-offset-8"
      >
        <LargeTitle title={t('account.editProfile')} />
        <AnimatedView entering={enterFromBelow(0)}>
          <AppText className="mt-1.5 text-label-sm text-muted">
            {t('account.editProfileSubtitle')}
          </AppText>
        </AnimatedView>
        <AnimatedView entering={enterFromBelow(1)} className="mt-7 gap-4">
          <TextField
            variant="outlined"
            label="Full name"
            value={form.name}
            onChangeText={form.handleNameChange}
            autoCapitalize="words"
            autoComplete="name"
            maxLength={160}
            error={form.nameError}
          />
          <TextField
            variant="outlined"
            label="Phone number"
            value={form.phone}
            editable={false}
            accessibilityState={{ disabled: true }}
            hint="Phone number cannot be changed here."
          />
          <Button
            label="Save name"
            disabled={!form.isNameChanged}
            loading={form.isSaving}
            onPress={form.handleSave}
          />
        </AnimatedView>

        <AnimatedView entering={enterFromBelow(2)} className="mt-8 border-t border-divider pt-6">
          <EmailVerification autoFocus={focus === 'email'} />
        </AnimatedView>

        <AnimatedView entering={enterFromBelow(3)} className="mt-8 border-t border-divider pt-6">
          <AppText className="text-label-lg font-bold text-foreground">GST Number (GSTIN)</AppText>
          <AppText className="mt-1 text-label-sm text-muted">
            Get tax invoices with GSTIN to claim Input Tax Credit.
          </AppText>
          <TextField
            variant="outlined"
            label="15-character GSTIN (optional)"
            value={normalizedGstin}
            onChangeText={(text) => setGstinInput(normalizeGstin(text))}
            placeholder="29ABCDE1234F1Z5"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={15}
            error={
              normalizedGstin.length > 0 && !gstinValid
                ? 'Enter a valid 15-character GSTIN'
                : undefined
            }
            className="mt-4"
          />
          <Button
            label={normalizedGstin.length === 0 && savedGstin ? 'Remove GSTIN' : 'Save GSTIN'}
            variant="primary"
            disabled={!gstinChanged || !gstinValid}
            onPress={() => {
              const next = normalizedGstin || null;
              saveGstin(next);
              setSavedGstin(normalizedGstin);
            }}
            className="mt-4"
          />
        </AnimatedView>
      </AppKeyboardAwareScrollView>
    </AppView>
  );
}

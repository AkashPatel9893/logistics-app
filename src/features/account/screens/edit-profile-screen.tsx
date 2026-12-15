import {
  AnimatedView,
  AppKeyboardAwareScrollView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
} from '@/components/layout';
import { AppText, AppView, Button, IconBadge, StatusTag, TextField } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { useLocalSearchParams } from '@/services/navigation';
import { enterFromBelow, useSharedValue } from '@/theme/motion';

import { EmailVerification } from '../components/email-verification';
import { useEditProfileForm } from '../hooks/use-edit-profile-form';

export function EditProfileScreen() {
  const { t } = useTranslation();
  const form = useEditProfileForm();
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
            label={t('profile.fullName')}
            value={form.name}
            onChangeText={form.handleNameChange}
            autoCapitalize="words"
            autoComplete="name"
            maxLength={160}
            error={form.nameError}
          />
          <TextField
            variant="outlined"
            label={t('profile.phoneNumber')}
            value={form.phone}
            editable={false}
            accessibilityState={{ disabled: true }}
            hint={t('profile.phoneReadOnlyHint')}
          />
          <Button
            label={t('profile.saveName')}
            disabled={!form.isNameChanged}
            loading={form.isSaving}
            onPress={form.handleSave}
          />
        </AnimatedView>

        <AnimatedView entering={enterFromBelow(2)} className="mt-8 border-t border-divider pt-6">
          <EmailVerification autoFocus={focus === 'email'} />
        </AnimatedView>

        <AnimatedView entering={enterFromBelow(3)} className="mt-8 border-t border-divider pt-6">
          <AppView
            accessibilityRole="summary"
            accessibilityState={{ disabled: true }}
            className="rounded-3xl border border-border/60 bg-surface-muted/60 p-4"
          >
            <AppView row className="items-start gap-3">
              <IconBadge
                name="receipt"
                tone="muted"
                iconSize={20}
                className="mt-0.5 size-10 shrink-0 rounded-xl bg-surface"
              />
              <AppView className="min-w-0 flex-1">
                <AppView row className="flex-wrap items-center gap-2">
                  <AppText className="text-label-md font-bold text-foreground">
                    {t('gstin.title')}
                  </AppText>
                  <StatusTag label={t('common.soon')} tone="neutral" />
                </AppView>
                <AppText className="mt-1 text-label-sm text-muted">
                  {t('gstin.comingSoonProfile')}
                </AppText>
              </AppView>
            </AppView>
          </AppView>
        </AnimatedView>
      </AppKeyboardAwareScrollView>
    </AppView>
  );
}

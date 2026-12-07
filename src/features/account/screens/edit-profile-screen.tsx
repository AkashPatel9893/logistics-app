import { AnimatedView, AppKeyboardAwareScrollView, FocusAwareStatusBar } from '@/components/layout';
import { AppPressable, AppText, AppView, Button, Icon, TextField } from '@/components/ui';
import { useLocalSearchParams } from '@/services/navigation';
import { enterFromBelow } from '@/theme/motion';

import { EmailVerification } from '../components/email-verification';
import { useEditProfileForm } from '../hooks/use-edit-profile-form';

export function EditProfileScreen() {
  const form = useEditProfileForm();
  // "Add your email" on Account opens this page with focus=email.
  const { focus } = useLocalSearchParams<{ focus?: string }>();

  return (
    <AppView className="flex-1 bg-background">
      <FocusAwareStatusBar />
      <AppKeyboardAwareScrollView
        bottomOffset={120}
        className="flex-1 pt-safe-offset-2"
        contentContainerClassName="px-5 pb-12"
      >
        {/* The same plain back arrow as the other Account pages. */}
        <AppView className="-ml-3 mb-2 h-14 justify-center">
          <AppPressable
            onPress={form.navigateBack}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Back"
            className="size-11 items-center justify-center rounded-full active:bg-surface-muted"
          >
            <Icon name="chevron.left" size={24} tone="foreground" />
          </AppPressable>
        </AppView>
        <AnimatedView entering={enterFromBelow(0)}>
          <AppText
            accessibilityRole="header"
            className="text-[36px] font-bold tracking-tight text-foreground"
          >
            Edit profile
          </AppText>
          <AppText className="mt-1.5 text-[14px] text-muted">
            Your name, phone number and email.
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
          <AppView className="opacity-60">
            <TextField
              variant="outlined"
              label="Phone number"
              value={form.phone}
              editable={false}
              accessibilityState={{ disabled: true }}
              hint="Phone number cannot be changed here."
            />
          </AppView>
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
      </AppKeyboardAwareScrollView>
    </AppView>
  );
}

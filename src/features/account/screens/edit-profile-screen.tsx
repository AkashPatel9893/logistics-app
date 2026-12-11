import {
  AnimatedView,
  AppKeyboardAwareScrollView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
} from '@/components/layout';
import { AppText, AppView, Button, TextField } from '@/components/ui';
import { useLocalSearchParams } from '@/services/navigation';
import { enterFromBelow, useSharedValue } from '@/theme/motion';

import { EmailVerification } from '../components/email-verification';
import { useEditProfileForm } from '../hooks/use-edit-profile-form';

export function EditProfileScreen() {
  const form = useEditProfileForm();
  // "Add your email" on Account opens this page with focus=email.
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const scrollY = useSharedValue(0);

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar title="Edit profile" scrollY={scrollY} onBack={form.navigateBack} />
      <AppKeyboardAwareScrollView
        bottomOffset={120}
        // This scroll view keeps the focused field above the keyboard, so the title follows its
        // scroll events instead of `LargeTitleScrollView`.
        onScroll={(event) => scrollY.set(event.nativeEvent.contentOffset.y)}
        scrollEventThrottle={16}
        className="flex-1"
        contentContainerClassName="px-5 pb-safe-offset-8"
      >
        <LargeTitle title="Edit profile" />
        <AnimatedView entering={enterFromBelow(0)}>
          <AppText className="mt-1.5 text-label-sm text-muted">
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

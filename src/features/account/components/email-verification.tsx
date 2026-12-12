import { AnimatedView } from '@/components/layout';
import { AppText, AppView, Button, Icon, TextField } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { DURATION, ENTER_EASE_OUT, FadeInDown } from '@/theme/motion';

import { useEmailVerification } from '../hooks/use-email-verification';

export function EmailVerification({ autoFocus = false }: { autoFocus?: boolean }) {
  const { t } = useTranslation();
  const email = useEmailVerification();

  return (
    <AppView className="gap-3">
      <TextField
        variant="outlined"
        label={t('profile.email')}
        autoFocus={autoFocus && !email.isSavedAndVerified}
        value={email.value}
        onChangeText={email.handleEmailChange}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        maxLength={254}
        error={email.sentTo ? undefined : email.error}
        hint={email.isSavedAndVerified ? undefined : t('profile.emailHint')}
        leading={
          email.isSavedAndVerified ? (
            <Icon name="checkmark.circle.fill" size={16} tone="success" />
          ) : null
        }
      />

      {email.sentTo ? (
        <AnimatedView
          entering={FadeInDown.duration(DURATION.enter).easing(ENTER_EASE_OUT)}
          className="gap-3"
        >
          <AppText className="text-label-sm text-muted">
            {t('profile.enterCodeSentTo')}
            <AppText className="text-label-sm font-bold text-foreground">{email.sentTo}</AppText>
          </AppText>
          <TextField
            variant="outlined"
            label={t('profile.verificationCode')}
            value={email.code}
            onChangeText={email.handleCodeChange}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            maxLength={8}
            error={email.error}
          />
          <AppView row className="items-stretch gap-3">
            <Button
              label={t('profile.resend')}
              variant="outline"
              className="flex-1"
              loading={email.isSending}
              onPress={email.sendCode}
            />
            <Button
              label={t('profile.verify')}
              className="flex-1"
              disabled={email.code.length < 4}
              loading={email.isVerifying}
              onPress={email.confirm}
            />
          </AppView>
        </AnimatedView>
      ) : email.isSavedAndVerified ? (
        <AppText className="text-label-sm font-semibold text-success">
          {t('profile.emailVerified')}
        </AppText>
      ) : (
        <Button
          label={email.isSavedUnverified ? t('profile.verifyEmail') : t('profile.sendCode')}
          variant="outline"
          disabled={!email.trimmed}
          loading={email.isSending}
          onPress={email.sendCode}
        />
      )}
    </AppView>
  );
}

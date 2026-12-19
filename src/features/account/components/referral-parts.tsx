import { AppPressable, AppText, AppView, Button, Divider, Icon } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { useWindowDimensions } from '@/services/native/native';
import { cn } from '@/utils/cn';
import { formatFare, formatShortDate } from '@/utils/format';

import type { ReferralFriend } from '../api/referral-api';

/** The dark card at the top: what a friend is worth, or a plain invite when no reward is set. */
export function ReferralHero({
  rewardPerFriend,
  trigger,
  deadlineDays,
  friendBonus,
}: {
  rewardPerFriend: number | null;
  trigger?: string | null;
  deadlineDays?: number | null;
  friendBonus?: number;
}) {
  const { t } = useTranslation();
  const isSignUpTrigger = trigger === 'SIGNED_UP';
  const subtitle = !rewardPerFriend
    ? t('refer.heroPlainSubtitle')
    : isSignUpTrigger
      ? t('refer.heroRewardSignUpSubtitle')
      : deadlineDays != null && deadlineDays > 0
        ? t('refer.heroRewardDeadlineSubtitle', { days: deadlineDays })
        : t('refer.heroRewardSubtitle');

  return (
    <AppView className="rounded-3xl bg-brand p-6 shadow-card-elevated">
      <AppView center className="size-12 rounded-2xl bg-brand-foreground/20">
        <Icon name="gift.fill" size={24} tone="brand-foreground" />
      </AppView>
      <AppText className="mt-5 text-heading-md font-bold tracking-tight text-brand-foreground">
        {rewardPerFriend
          ? t('refer.heroGetAmount', { amount: formatFare(rewardPerFriend) })
          : t('refer.heroInviteTitle')}
      </AppText>
      <AppText className="mt-1.5 text-paragraph-md text-brand-foreground/85">{subtitle}</AppText>
      {friendBonus != null && friendBonus > 0 ? (
        <AppView className="mt-3 self-start rounded-full bg-brand-foreground/15 px-3 py-1">
          <AppText className="text-label-xs font-semibold text-brand-foreground">
            {t('refer.friendBonusPill', { amount: formatFare(friendBonus) })}
          </AppText>
        </AppView>
      ) : null}
    </AppView>
  );
}

/** Your code in a dashed box (long-press selects it), with the Share invite button under it. */
export function ReferralCodeCard({ code, onShare }: { code: string; onShare: () => void }) {
  const { t } = useTranslation();
  // Android's shrink-to-fit ignores letter spacing, so on a narrow screen (largest display size)
  // wide spacing pushed the last letter out of the box. Space the letters less there.
  const narrow = useWindowDimensions().width < 360;
  return (
    <AppView className="mt-4 rounded-3xl border border-divider bg-background p-5">
      <AppText className="text-label-sm font-medium text-muted">{t('refer.yourCode')}</AppText>
      <AppView className="mt-2 items-center rounded-2xl border border-dashed border-border-strong bg-surface-muted px-4 py-4">
        <AppText
          selectable
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          accessibilityLabel={`${t('refer.yourCode')} ${code.split('').join(' ')}`}
          className={cn(
            'text-center text-heading-md font-bold text-foreground',
            narrow ? 'pl-[2px] tracking-[2px]' : 'pl-[6px] tracking-[6px]',
          )}
        >
          {code}
        </AppText>
      </AppView>
      <Button
        label={t('refer.shareInvite')}
        variant="primary"
        size="lg"
        leftIcon={<Icon name="square.and.arrow.up" size={18} tone="brand-foreground" />}
        onPress={onShare}
        className="mt-4"
      />
    </AppView>
  );
}

/** "Earned so far": referral money already in the wallet; opens Wallet. */
export function ReferralEarnedRow({ amount, onPress }: { amount: number; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <AppPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t('refer.earnedSoFar')} ${formatFare(amount)}. ${t('refer.inYourWallet')}`}
      className="mt-4 flex-row items-center rounded-2xl bg-surface-muted px-4 py-4 active:opacity-80"
    >
      <AppView className="flex-1 pr-3">
        <AppText className="text-label-sm text-muted">{t('refer.earnedSoFar')}</AppText>
        <AppText className="mt-0.5 text-heading-xs font-bold tabular-nums text-foreground">
          {formatFare(amount)}
        </AppText>
      </AppView>
      <AppView row className="shrink-0 items-center gap-1">
        <AppText className="text-label-sm font-medium text-foreground">
          {t('refer.inYourWallet')}
        </AppText>
        <Icon name="chevron.right" size={16} tone="muted" />
      </AppView>
    </AppPressable>
  );
}

export function ReferralSteps({
  trigger,
  deadlineDays,
  friendBonus,
}: {
  trigger?: string | null;
  deadlineDays?: number | null;
  friendBonus?: number;
}) {
  const { t } = useTranslation();
  const isSignUpTrigger = trigger === 'SIGNED_UP';
  const step3 = isSignUpTrigger
    ? friendBonus && friendBonus > 0
      ? t('refer.step3SignUpWithBonus', { amount: formatFare(friendBonus) })
      : t('refer.step3SignUp')
    : deadlineDays != null && deadlineDays > 0
      ? friendBonus && friendBonus > 0
        ? t('refer.step3DeadlineWithBonus', {
            days: deadlineDays,
            amount: formatFare(friendBonus),
          })
        : t('refer.step3Deadline', { days: deadlineDays })
      : friendBonus && friendBonus > 0
        ? t('refer.step3WithBonus', { amount: formatFare(friendBonus) })
        : t('refer.step3');

  const steps = [t('refer.step1'), t('refer.step2'), step3];

  return (
    <AppView className="mt-8">
      <AppText accessibilityRole="header" className="text-heading-xs font-bold text-foreground">
        {t('refer.howItWorks')}
      </AppText>
      {steps.map((stepText, index) => (
        <AppView key={index} row className="mt-4 items-start">
          <AppView center className="mr-3 mt-0.5 size-6 rounded-full bg-surface-muted">
            <AppText
              maxFontSizeMultiplier={1.1}
              className="text-label-xs font-bold tabular-nums text-foreground"
            >
              {index + 1}
            </AppText>
          </AppView>
          <AppText className="flex-1 text-paragraph-md text-foreground">{stepText}</AppText>
        </AppView>
      ))}
    </AppView>
  );
}

export function ReferralFriendRow({
  friend,
  isLast,
  trigger,
}: {
  friend: ReferralFriend;
  isLast: boolean;
  trigger?: string | null;
}) {
  const { t } = useTranslation();
  const isSignUpTrigger = trigger === 'SIGNED_UP';
  const status =
    friend.status === 'REWARDED'
      ? {
          text:
            friend.rewardAmount > 0
              ? t('refer.youGotAmount', { amount: formatFare(friend.rewardAmount) })
              : t('refer.rewarded'),
          done: true,
        }
      : friend.status === 'EXPIRED'
        ? { text: isSignUpTrigger ? t('refer.expiredGeneric') : t('refer.expired'), done: false }
        : {
            text: isSignUpTrigger ? t('refer.waitingSignUp') : t('refer.waitingFirstDelivery'),
            done: false,
          };
  const initial = friend.name.trim().charAt(0).toUpperCase() || '?';
  return (
    <AppView>
      <AppView row className="items-center py-3.5">
        <AppView center className="mr-3 size-11 rounded-full bg-surface-muted">
          <AppText maxFontSizeMultiplier={1.1} className="text-label-md font-bold text-foreground">
            {initial}
          </AppText>
        </AppView>
        <AppView className="flex-1">
          <AppView row className="items-center justify-between gap-2">
            <AppText numberOfLines={1} className="flex-1 text-label-md font-medium text-foreground">
              {friend.name}
            </AppText>
            {friend.joinedAt ? (
              <AppText className="shrink-0 text-label-sm text-muted">
                {formatShortDate(friend.joinedAt)}
              </AppText>
            ) : null}
          </AppView>
          <AppText
            className={cn(
              'mt-0.5 text-label-sm',
              status.done ? 'font-medium text-success' : 'text-muted',
            )}
          >
            {status.text}
          </AppText>
        </AppView>
      </AppView>
      {!isLast ? <Divider className="ml-14" /> : null}
    </AppView>
  );
}

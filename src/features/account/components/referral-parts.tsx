import { AppPressable, AppText, AppView, Button, Divider, Icon } from '@/components/ui';
import { cn } from '@/utils/cn';
import { formatFare, formatShortDate } from '@/utils/format';

import type { ReferralFriend } from '../api/referral-api';

/** The dark card at the top: what a friend is worth, or a plain invite when no reward is set. */
export function ReferralHero({ rewardPerFriend }: { rewardPerFriend: number | null }) {
  return (
    <AppView className="rounded-3xl bg-brand p-6 shadow-card-elevated">
      <AppView center className="size-12 rounded-2xl bg-brand-foreground/20">
        <Icon name="gift.fill" size={24} tone="brand-foreground" />
      </AppView>
      <AppText className="mt-5 text-heading-md font-bold tracking-tight text-brand-foreground">
        {rewardPerFriend ? `Get ${formatFare(rewardPerFriend)}` : 'Invite friends to Ryno'}
      </AppText>
      <AppText className="mt-1.5 text-paragraph-md text-brand-foreground/85">
        {rewardPerFriend
          ? 'for every friend who joins with your code and completes their first delivery'
          : 'Share your code with friends who send parcels'}
      </AppText>
    </AppView>
  );
}

/** Your code in a dashed box (long-press selects it), with the Share invite button under it. */
export function ReferralCodeCard({ code, onShare }: { code: string; onShare: () => void }) {
  return (
    <AppView className="mt-4 rounded-3xl border border-divider bg-background p-5">
      <AppText className="text-label-sm font-medium text-muted">Your referral code</AppText>
      <AppView className="mt-2 items-center rounded-2xl border border-dashed border-border-strong bg-surface-muted px-4 py-4">
        <AppText
          selectable
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          accessibilityLabel={`Your referral code ${code.split('').join(' ')}`}
          className="pl-[6px] text-center text-heading-md font-bold tracking-[6px] text-foreground"
        >
          {code}
        </AppText>
      </AppView>
      <Button
        label="Share invite"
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
  return (
    <AppPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Earned so far ${formatFare(amount)}. Open wallet`}
      className="mt-4 flex-row items-center rounded-2xl bg-surface-muted px-4 py-4 active:opacity-80"
    >
      <AppView className="flex-1 pr-3">
        <AppText className="text-label-sm text-muted">Earned so far</AppText>
        <AppText className="mt-0.5 text-heading-xs font-bold tabular-nums text-foreground">
          {formatFare(amount)}
        </AppText>
      </AppView>
      <AppView row className="shrink-0 items-center gap-1">
        <AppText className="text-label-sm font-medium text-foreground">In your wallet</AppText>
        <Icon name="chevron.right" size={16} tone="muted" />
      </AppView>
    </AppPressable>
  );
}

const STEPS = [
  'Share your code with a friend',
  'They enter it when they sign up for Ryno',
  'Their first delivery is done, and your reward lands in your Ryno wallet',
];

export function ReferralSteps() {
  return (
    <AppView className="mt-8">
      <AppText accessibilityRole="header" className="text-heading-xs font-bold text-foreground">
        How it works
      </AppText>
      {STEPS.map((step, index) => (
        <AppView key={step} row className="mt-4 items-start">
          <AppView center className="mr-3 mt-0.5 size-6 rounded-full bg-surface-muted">
            <AppText
              maxFontSizeMultiplier={1.1}
              className="text-label-xs font-bold tabular-nums text-foreground"
            >
              {index + 1}
            </AppText>
          </AppView>
          <AppText className="flex-1 text-paragraph-md text-foreground">{step}</AppText>
        </AppView>
      ))}
    </AppView>
  );
}

function friendStatus(friend: ReferralFriend): { text: string; done: boolean } {
  switch (friend.status) {
    case 'REWARDED':
      return {
        text: friend.rewardAmount > 0 ? `You got ${formatFare(friend.rewardAmount)}` : 'Rewarded',
        done: true,
      };
    case 'EXPIRED':
      return { text: 'Expired before their first delivery', done: false };
    default:
      return { text: 'Joined, waiting for their first delivery', done: false };
  }
}

export function ReferralFriendRow({ friend, isLast }: { friend: ReferralFriend; isLast: boolean }) {
  const status = friendStatus(friend);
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

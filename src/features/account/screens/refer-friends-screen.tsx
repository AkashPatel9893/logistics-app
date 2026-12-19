import { AppRefreshControl, SkeletonCardList } from '@/components/feedback';
import {
  AnimatedView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
  LargeTitleScrollView,
  useLargeTitle,
} from '@/components/layout';
import { AppText, AppView, Button } from '@/components/ui';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { useTranslation } from '@/lib/i18n';
import { shareText } from '@/services/native/native';
import { goBack, useRouter } from '@/services/navigation';
import { enterFromBelow } from '@/theme/motion';
import { getErrorMessage } from '@/utils/error';

import { useReferral } from '../api/use-referral-query';
import {
  ReferralCodeCard,
  ReferralEarnedRow,
  ReferralFriendRow,
  ReferralHero,
  ReferralSteps,
} from '../components/referral-parts';

/**
 * Refer friends (`GET /customers/me/referral`): the reward per friend, your code with Share invite
 * (the backend's share message, with the code and link), what you've earned, and the friends who
 * used your code.
 */
export function ReferFriendsScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const referral = useReferral();
  const { refreshing, refresh } = usePullToRefresh();
  const onRefresh = () => void refresh(() => referral.refetch({ throwOnError: true }));
  const info = referral.data;
  const { scrollY, scrollRef, onScroll } = useLargeTitle();

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar
        title={t('account.referTitle')}
        scrollY={scrollY}
        onBack={() => goBack(router)}
      />
      {referral.isPending || referral.isError || !info?.code ? (
        <LargeTitle title={t('account.referTitle')} className="mb-2 px-5" />
      ) : null}

      {referral.isPending ? (
        <AppView className="px-5 pt-2">
          <SkeletonCardList count={3} />
        </AppView>
      ) : referral.isError || !info?.code ? (
        <AppView className="flex-1 items-center justify-center px-8">
          <AppText className="mb-4 text-center text-label-sm text-muted">
            {referral.isError ? getErrorMessage(referral.error) : t('refer.notReady')}
          </AppText>
          <Button label={t('common.tryAgain')} size="md" onPress={() => void referral.refetch()} />
        </AppView>
      ) : (
        <LargeTitleScrollView
          scrollRef={scrollRef}
          onScroll={onScroll}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerClassName="px-5 pb-safe-offset-8"
        >
          <LargeTitle title={t('account.referTitle')} className="mb-4" />
          <AnimatedView entering={enterFromBelow(0)}>
            <ReferralHero
              rewardPerFriend={info.rewardPerFriend}
              trigger={info.trigger}
              deadlineDays={info.deadlineDays}
              friendBonus={info.friendBonus}
            />
            <ReferralCodeCard code={info.code} onShare={() => void shareText(info.shareMessage)} />
            {info.totalEarned > 0 ? (
              <ReferralEarnedRow amount={info.totalEarned} onPress={() => router.push('/wallet')} />
            ) : null}
          </AnimatedView>

          <AnimatedView entering={enterFromBelow(1)}>
            <ReferralSteps
              trigger={info.trigger}
              deadlineDays={info.deadlineDays}
              friendBonus={info.friendBonus}
            />
          </AnimatedView>

          <AnimatedView entering={enterFromBelow(2)} className="mt-8">
            <AppText
              accessibilityRole="header"
              className="text-heading-xs font-bold text-foreground"
            >
              {t('refer.yourFriends')}
            </AppText>
            {info.friends.length === 0 ? (
              <AppText className="mt-2 text-paragraph-md text-muted">
                {t('refer.noFriendsYet')}
              </AppText>
            ) : (
              <AppView className="mt-1">
                {info.friends.map((friend, index) => (
                  <ReferralFriendRow
                    key={`${friend.name}-${friend.joinedAt}-${index}`}
                    friend={friend}
                    isLast={index === info.friends.length - 1}
                    trigger={info.trigger}
                  />
                ))}
              </AppView>
            )}
          </AnimatedView>
        </LargeTitleScrollView>
      )}
    </AppView>
  );
}

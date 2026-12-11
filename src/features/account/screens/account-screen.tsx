import { useFloatingTabBarInset } from '@/components/layout/floating-tab-bar';
import { AppRefreshControl } from '@/components/feedback';
import {
  AnimatedView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
  LargeTitleScrollView,
  useLargeTitle,
} from '@/components/layout';
import { AppPressable, AppText, AppView, Icon, type IconName } from '@/components/ui';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { useActiveRidesInset } from '@/features/orders';
import { formatFare } from '@/utils/format';
import { enterFromBelow } from '@/theme/motion';
import { useRouter } from '@/services/navigation';
import { websitePageHref, websiteUrl, type WebsitePage } from '@/services/navigation/website';

import { AccountFooter } from '../components/account-footer';
import {
  AccountLinkRow,
  AccountPromoCard,
  AccountTile,
  LogoutRow,
} from '../components/account-parts';
import { useAccountOverview } from '../hooks/use-account-overview';

const WEBSITE_LINKS: { page: WebsitePage; title: string; icon: IconName }[] = [
  { page: 'terms', title: 'Terms of use', icon: 'scroll' },
  { page: 'privacy', title: 'Privacy policy', icon: 'checkmark.shield.fill' },
  { page: 'refunds', title: 'Refunds & cancellations', icon: 'receipt' },
  { page: 'about', title: 'About Ryno', icon: 'info.circle' },
];

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '');
}

/** Page padding (16) + row inset (4) + avatar (76) + gap (12): the resting name stays clear of the avatar. */
const AVATAR_CLEARANCE = 20 + 76 + 12;

export function AccountScreen() {
  const router = useRouter();
  const tabBarInset = useFloatingTabBarInset();
  const activeRidesInset = useActiveRidesInset();
  const {
    name,
    phone,
    identity,
    credits,
    savedCount,
    version,
    handleBusinessEnquiry,
    handleLogout,
    refetchAll,
  } = useAccountOverview();
  const { refreshing, refresh } = usePullToRefresh();
  const onRefresh = () => void refresh(refetchAll);

  const { scrollY, scrollRef, onScroll } = useLargeTitle();
  const emailUnverified = Boolean(identity && (!identity.email || !identity.emailVerified));

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      {/* Your name is the page's title: big beside the avatar, and it moves into the bar on scroll. */}
      <LargeTitleBar title={name} scrollY={scrollY} titleInsetRight={AVATAR_CLEARANCE} />
      <LargeTitleScrollView
        scrollRef={scrollRef}
        onScroll={onScroll}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName="px-4"
        contentContainerStyle={{ paddingBottom: tabBarInset + 16 + activeRidesInset }}
      >
        <AnimatedView entering={enterFromBelow(0)} className="flex-row items-start px-1">
          <AppView className="flex-1 pr-3">
            <LargeTitle title={name} />
            {phone ? (
              <AppView className="mt-2 self-start rounded-lg bg-surface-muted px-2.5 py-1">
                <AppText className="text-label-sm font-medium text-foreground">{phone}</AppText>
              </AppView>
            ) : null}
          </AppView>
          <AppPressable
            onPress={() => router.push('/edit-profile')}
            pressScale={0.95}
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            className="mt-2 size-[76px] items-center justify-center rounded-full bg-brand"
          >
            <AppText
              maxFontSizeMultiplier={1.05}
              className="text-heading-md font-bold text-brand-foreground"
            >
              {initials(name).toUpperCase() || '?'}
            </AppText>
            <AppView className="absolute bottom-0 right-0 size-7 items-center justify-center rounded-full border-2 border-background bg-surface">
              <Icon name="pencil" size={12} tone="foreground" />
            </AppView>
          </AppPressable>
        </AnimatedView>

        {/* One way into each place: the avatar opens the profile, the tiles open the rest. */}
        <AnimatedView entering={enterFromBelow(1)} className="mt-6 flex-row items-stretch gap-3">
          <AccountTile
            icon="questionmark.circle"
            label="Help"
            onPress={() => router.push('/support')}
          />
          <AccountTile
            icon="wallet.pass.fill"
            label="Wallet"
            subtitle={credits > 0 ? formatFare(credits) : undefined}
            onPress={() => router.push('/wallet')}
          />
          <AccountTile
            icon="heart"
            label="Saved"
            badge={savedCount > 0 ? String(savedCount) : undefined}
            onPress={() => router.push('/saved-addresses')}
          />
        </AnimatedView>

        <AnimatedView entering={enterFromBelow(2)} className="mt-4 gap-3">
          {emailUnverified ? (
            <AccountPromoCard
              title={identity?.email ? 'Verify your email' : 'Add your email'}
              subtitle="Get trip receipts and important updates in your inbox"
              icon="envelope.fill"
              tone="brand"
              tint="bg-brand-soft"
              onPress={() => router.push({ pathname: '/edit-profile', params: { focus: 'email' } })}
            />
          ) : null}
          <AccountPromoCard
            title="Refer friends"
            subtitle="Share your code and earn Ryno credits when friends book"
            icon="gift.fill"
            tone="brand"
            tint="bg-brand-soft"
            onPress={() => router.push('/refer-friends')}
          />
          <AccountPromoCard
            title="Ryno for Business"
            subtitle="Monthly billing and a dedicated team for your deliveries"
            icon="storefront.fill"
            tone="brand"
            tint="bg-brand-soft"
            onPress={() => {
              const href = websitePageHref('business');
              if (href) router.push(href);
              else handleBusinessEnquiry();
            }}
          />
        </AnimatedView>

        {websiteUrl('terms') ? (
          <AnimatedView entering={enterFromBelow(3)} className="mt-5">
            {WEBSITE_LINKS.map((link) => (
              <AccountLinkRow
                key={link.page}
                icon={link.icon}
                title={link.title}
                onPress={() => {
                  const href = websitePageHref(link.page);
                  if (href) router.push(href);
                }}
              />
            ))}
          </AnimatedView>
        ) : null}

        <AnimatedView entering={enterFromBelow(4)} className="mt-3 border-t border-divider pt-2">
          <LogoutRow onPress={handleLogout} />
        </AnimatedView>

        <AccountFooter version={version} />
      </LargeTitleScrollView>
    </AppView>
  );
}

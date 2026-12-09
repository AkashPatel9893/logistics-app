import { useFloatingTabBarInset } from '@/components/layout/floating-tab-bar';
import { AppRefreshControl } from '@/components/feedback';
import { AnimatedView, AppScrollView, FocusAwareStatusBar } from '@/components/layout';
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

  const emailUnverified = Boolean(identity && (!identity.email || !identity.emailVerified));

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <AppScrollView
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName="px-4 pt-5"
        contentContainerStyle={{ paddingBottom: tabBarInset + 16 + activeRidesInset }}
      >
        <AnimatedView entering={enterFromBelow(0)} className="flex-row items-center">
          <AppView className="flex-1 pr-3">
            <AppText
              accessibilityRole="header"
              numberOfLines={2}
              className="text-[36px] font-bold leading-[40px] tracking-tight text-foreground"
            >
              {name}
            </AppText>
            {phone ? (
              <AppView className="mt-2 self-start rounded-lg bg-surface-muted px-2.5 py-1">
                <AppText className="text-[14px] font-medium text-foreground">{phone}</AppText>
              </AppView>
            ) : null}
          </AppView>
          <AppPressable
            onPress={() => router.push('/edit-profile')}
            pressScale={0.95}
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            className="size-[76px] items-center justify-center rounded-full bg-brand"
          >
            <AppText className="text-[28px] font-bold text-brand-foreground">
              {initials(name).toUpperCase() || '?'}
            </AppText>
            <AppView className="absolute bottom-0 right-0 size-7 items-center justify-center rounded-full border-2 border-background bg-surface">
              <Icon name="pencil" size={12} tone="foreground" />
            </AppView>
          </AppPressable>
        </AnimatedView>

        {/* One way into each place: the avatar opens the profile, the tiles open the rest. */}
        <AnimatedView entering={enterFromBelow(1)} className="mt-6 flex-row gap-3">
          <AccountTile
            icon="questionmark.circle"
            label="Help"
            onPress={() => router.push('/support')}
          />
          <AccountTile
            icon="wallet.pass.fill"
            label="Wallet"
            badge={credits > 0 ? formatFare(credits) : undefined}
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
            title="Ship often? Go business"
            subtitle="Monthly billing and a dedicated team for your deliveries"
            icon="storefront.fill"
            tone="foreground"
            tint="bg-surface-muted"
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
      </AppScrollView>
    </AppView>
  );
}

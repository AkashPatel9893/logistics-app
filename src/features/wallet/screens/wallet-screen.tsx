import { AppRefreshControl, EmptyState, SkeletonCardList } from '@/components/feedback';
import {
  AnimatedView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
  LargeTitleScrollView,
  useLargeTitle,
} from '@/components/layout';
import {
  ActionPill,
  AppText,
  AppView,
  Button,
  Divider,
  IconBadge,
  type IconName,
} from '@/components/ui';
import type { ThemeColor } from '@/theme/use-theme-color';
import { cn } from '@/utils/cn';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { getErrorMessage } from '@/utils/error';
import { formatFare } from '@/utils/format';
import { enterFromBelow, listItemEnter } from '@/theme/motion';
import { ONLINE_PAYMENTS_ENABLED } from '@/constants/env';
import { goBack, useRouter } from '@/services/navigation';
import { useWallet } from '@/features/wallet/api/use-wallet-queries';

import { TransactionRow } from '../components/transaction-row';
import { TripStatusStrip } from '@/features/orders';

function PaymentMethodRow({
  icon,
  tone,
  tint,
  label,
  subtitle,
  isLast = false,
}: {
  icon: IconName;
  tone: ThemeColor;
  tint: string;
  label: string;
  subtitle: string;
  isLast?: boolean;
}) {
  return (
    <AppView>
      <AppView row className="items-center py-3.5">
        <IconBadge
          name={icon}
          tone={tone}
          iconSize={20}
          className={cn('mr-4 size-11 rounded-xl', tint)}
        />
        <AppView className="flex-1">
          <AppText className="text-label-md font-medium text-foreground">{label}</AppText>
          <AppText className="mt-0.5 text-label-sm text-muted">{subtitle}</AppText>
        </AppView>
      </AppView>
      {!isLast ? <Divider className="ml-[60px]" /> : null}
    </AppView>
  );
}

/**
 * The top of Wallet: a dark credits card (with Add money when online payment is on), the payment
 * methods trips accept (chosen when booking), then the "Transactions" heading.
 */
function WalletBalanceHeader({
  balance,
  onAddMoney,
}: {
  balance: number;
  onAddMoney?: () => void;
}) {
  return (
    <>
      <AnimatedView entering={enterFromBelow(0)}>
        <AppView className="min-h-[190px] justify-between rounded-3xl bg-brand p-6 shadow-card-elevated">
          <AppView>
            <AppText className="text-label-md font-medium text-brand-foreground/85">
              Ryno credits
            </AppText>
            <AppText
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              className="mt-2 text-heading-xxl font-bold tabular-nums tracking-tight text-brand-foreground"
            >
              {formatFare(balance)}
            </AppText>
          </AppView>
          <AppView className="mt-6">
            <AppText className="text-label-sm text-brand-foreground/80">
              {onAddMoney ? 'Refunds and rewards land here too' : 'Refunds and rewards land here'}
            </AppText>
            {onAddMoney ? (
              <ActionPill
                label="Add money"
                icon="plus"
                iconTone="brand"
                variant="surface"
                size="md"
                accessibilityLabel="Add money to Ryno credits"
                onPress={onAddMoney}
                textClassName="text-brand-strong"
                className="mt-4 self-start bg-surface px-5"
              />
            ) : null}
          </AppView>
        </AppView>
      </AnimatedView>

      <AnimatedView entering={enterFromBelow(1)}>
        <AppText
          accessibilityRole="header"
          className="mb-1 mt-8 text-heading-sm font-bold tracking-tight text-foreground"
        >
          Payment methods
        </AppText>
        {onAddMoney ? (
          <PaymentMethodRow
            icon="globe"
            tone="brand"
            tint="bg-brand-soft"
            label="Pay online"
            subtitle="UPI, netbanking or wallet, before or after the trip"
          />
        ) : null}
        <PaymentMethodRow
          icon="banknote"
          tone="success"
          tint="bg-success/15"
          label="Cash"
          subtitle="Pay the driver at the end of the trip"
        />
        <PaymentMethodRow
          icon="iphone"
          tone="brand"
          tint="bg-brand-soft"
          label="UPI Scan and Pay"
          subtitle="Scan the driver's QR with any UPI app"
          isLast
        />
      </AnimatedView>

      <AppText
        accessibilityRole="header"
        className="mb-3 mt-8 text-heading-sm font-bold tracking-tight text-foreground"
      >
        Transactions
      </AppText>
    </>
  );
}

export function WalletScreen() {
  const router = useRouter();
  const walletQuery = useWallet();

  const wallet = walletQuery.data;
  const { scrollY, scrollRef, onScroll } = useLargeTitle();
  const onAddMoney = ONLINE_PAYMENTS_ENABLED ? () => router.push('/add-money') : undefined;
  const { refreshing, refresh } = usePullToRefresh();
  const onRefresh = () =>
    void refresh(() => Promise.all([walletQuery.refetch({ throwOnError: true })]));

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar title="Wallet" scrollY={scrollY} onBack={() => goBack(router)} />
      {walletQuery.isPending || walletQuery.isError || !wallet ? (
        <AppView className="px-4">
          <LargeTitle title="Wallet" className="mb-2 px-1" />
          <TripStatusStrip className="-mx-4" />
        </AppView>
      ) : null}

      {walletQuery.isPending ? (
        <AppView className="p-4">
          <SkeletonCardList count={3} />
        </AppView>
      ) : walletQuery.isError || !wallet ? (
        <AppView className="flex-1 items-center justify-center px-8">
          <AppText className="mb-4 text-center text-label-sm text-muted">
            {getErrorMessage(walletQuery.error)}
          </AppText>
          <Button label="Try again" size="md" onPress={() => walletQuery.refetch()} />
        </AppView>
      ) : (
        <LargeTitleScrollView
          scrollRef={scrollRef}
          onScroll={onScroll}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerClassName="px-4 pb-safe-offset-6"
        >
          <LargeTitle title="Wallet" className="mb-2 px-1" />
          <TripStatusStrip className="-mx-4" />
          <AppView className="pt-2">
            <WalletBalanceHeader balance={wallet.balance} onAddMoney={onAddMoney} />
          </AppView>
          {wallet.transactions.length === 0 ? (
            <AppView className="flex-1 justify-center pb-16">
              <EmptyState
                illustration="wallet"
                title="No transactions yet"
                subtitle="Your Ryno credit additions, refunds, and trip payments will appear here."
              />
            </AppView>
          ) : (
            wallet.transactions.map((transaction, index) => (
              <AnimatedView key={transaction.id} entering={listItemEnter(index + 1)}>
                <TransactionRow transaction={transaction} />
              </AnimatedView>
            ))
          )}
        </LargeTitleScrollView>
      )}
    </AppView>
  );
}

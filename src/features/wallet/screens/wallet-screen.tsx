import { AppRefreshControl, EmptyState, SkeletonCardList } from '@/components/feedback';
import { AnimatedView, AppFlatList, AppScrollView, FocusAwareStatusBar } from '@/components/layout';
import {
  AppPressable,
  AppText,
  AppView,
  Button,
  Icon,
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
    <AppView row className="items-center py-3">
      <IconBadge
        name={icon}
        tone={tone}
        iconSize={20}
        className={cn('mr-4 size-11 rounded-xl', tint)}
      />
      <AppView className={cn('flex-1 py-1', !isLast && 'border-b border-divider pb-4')}>
        <AppText className="text-[16px] font-medium text-foreground">{label}</AppText>
        <AppText className="mt-0.5 text-[14px] text-muted">{subtitle}</AppText>
      </AppView>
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
        <AppView className="min-h-[190px] justify-between rounded-3xl bg-foreground p-6">
          <AppView>
            <AppText className="text-[16px] font-medium text-background/80">Ryno credits</AppText>
            <AppText className="mt-2 text-[40px] font-bold tabular-nums tracking-tight text-background">
              {formatFare(balance)}
            </AppText>
          </AppView>
          <AppView row className="mt-6 flex-wrap items-center gap-2">
            {onAddMoney ? (
              <AppPressable
                onPress={onAddMoney}
                accessibilityRole="button"
                accessibilityLabel="Add money to Ryno credits"
                className="flex-row items-center gap-1.5 rounded-full bg-background px-3.5 py-2 active:opacity-80"
              >
                <Icon name="plus" size={14} tone="foreground" />
                <AppText className="text-[14px] font-semibold text-foreground">Add money</AppText>
              </AppPressable>
            ) : null}
            <AppView row className="items-center gap-2 rounded-full bg-background/15 px-3.5 py-2">
              <Icon name="arrow.clockwise" size={14} tone="background" />
              <AppText className="text-[14px] font-semibold text-background">
                Refunds and rewards land here
              </AppText>
            </AppView>
          </AppView>
        </AppView>
      </AnimatedView>

      <AnimatedView entering={enterFromBelow(1)}>
        <AppText
          accessibilityRole="header"
          className="mb-1 mt-8 text-[24px] font-bold tracking-tight text-foreground"
        >
          Payment methods
        </AppText>
        {onAddMoney ? (
          <PaymentMethodRow
            icon="smartphone"
            tone="foreground"
            tint="bg-surface-muted"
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
          tone="background"
          tint="bg-foreground"
          label="UPI Scan and Pay"
          subtitle="Scan the driver's QR with any UPI app"
          isLast
        />
      </AnimatedView>

      <AppText
        accessibilityRole="header"
        className="mb-3 mt-8 text-[24px] font-bold tracking-tight text-foreground"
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
  const onAddMoney = ONLINE_PAYMENTS_ENABLED ? () => router.push('/add-money') : undefined;
  const { refreshing, refresh } = usePullToRefresh();
  const onRefresh = () =>
    void refresh(() => Promise.all([walletQuery.refetch({ throwOnError: true })]));

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      {/* The same back arrow and large title as Saved addresses, Review booking and Pay with. */}
      <AppView className="h-14 justify-center px-2">
        <AppPressable
          onPress={() => goBack(router)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
          className="size-11 items-center justify-center rounded-full active:bg-surface-muted"
        >
          <Icon name="chevron.left" size={24} tone="foreground" />
        </AppPressable>
      </AppView>
      <AppText
        accessibilityRole="header"
        className="mb-2 px-5 text-[36px] font-bold tracking-tight text-foreground"
      >
        Wallet
      </AppText>
      <TripStatusStrip />

      {walletQuery.isPending ? (
        <AppView className="p-4">
          <SkeletonCardList count={3} />
        </AppView>
      ) : walletQuery.isError || !wallet ? (
        <AppView className="flex-1 items-center justify-center px-8">
          <AppText className="mb-4 text-center text-[14px] text-muted">
            {getErrorMessage(walletQuery.error)}
          </AppText>
          <Button label="Try again" size="md" onPress={() => walletQuery.refetch()} />
        </AppView>
      ) : wallet.transactions.length === 0 ? (
        <AppScrollView
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerClassName="p-4 pb-safe-offset-6"
        >
          <WalletBalanceHeader balance={wallet.balance} onAddMoney={onAddMoney} />
          <AppView className="flex-1 justify-center pb-16">
            <EmptyState
              illustration="wallet"
              title="No transactions yet"
              subtitle="Your Ryno credit additions, refunds, and trip payments will appear here."
            />
          </AppView>
        </AppScrollView>
      ) : (
        <AppFlatList
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          data={wallet.transactions}
          keyExtractor={(item) => item.id}
          contentContainerClassName="p-4 pb-safe-offset-6"
          ListHeaderComponent={
            <WalletBalanceHeader balance={wallet.balance} onAddMoney={onAddMoney} />
          }
          renderItem={({ item: transaction, index }) => (
            <AnimatedView entering={listItemEnter(index + 1)}>
              <TransactionRow transaction={transaction} />
            </AnimatedView>
          )}
        />
      )}
    </AppView>
  );
}

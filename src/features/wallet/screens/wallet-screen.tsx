import { AppRefreshControl, EmptyState, SkeletonCardList } from '@/components/feedback';
import {
  AnimatedView,
  AppFlatList,
  AppScrollView,
  FocusAwareStatusBar,
  ScreenHeader,
} from '@/components/layout';
import { AppText, AppView, Button, Card, IconBadge, SectionLabel } from '@/components/ui';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { getErrorMessage } from '@/utils/error';
import { formatFare } from '@/utils/format';
import { enterFromBelow, listItemEnter } from '@/theme/motion';
import { goBack, useRouter } from '@/services/navigation';
import { useWallet } from '@/features/wallet/api/use-wallet-queries';

import { TransactionRow } from '../components/transaction-row';
import { TripStatusStrip } from '@/features/orders';

function WalletBalanceHeader({ balance }: { balance: number }) {
  return (
    <>
      <AnimatedView entering={enterFromBelow(0)}>
        <Card variant="elevated" className="mb-6 rounded-3xl p-0">
          <AppView className="p-5">
            <AppView row className="items-center gap-2">
              <IconBadge
                name="wallet.pass.fill"
                tone="brand"
                iconSize={16}
                className="size-9 rounded-xl bg-brand-soft"
              />
              <AppText className="text-[14px] font-semibold text-muted">Ryno credits</AppText>
            </AppView>
            <AppText className="mt-3 text-[34px] font-black tabular-nums tracking-tight text-foreground">
              {formatFare(balance)}
            </AppText>
          </AppView>
        </Card>
      </AnimatedView>
      <SectionLabel>Transactions</SectionLabel>
    </>
  );
}

export function WalletScreen() {
  const router = useRouter();
  const walletQuery = useWallet();

  const wallet = walletQuery.data;
  const { refreshing, refresh } = usePullToRefresh();
  const onRefresh = () =>
    void refresh(() => Promise.all([walletQuery.refetch({ throwOnError: true })]));

  return (
    <AppView className="flex-1 bg-grouped">
      <FocusAwareStatusBar />
      <ScreenHeader title="Payments" onBack={() => goBack(router)} />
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
          <WalletBalanceHeader balance={wallet.balance} />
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
          ListHeaderComponent={<WalletBalanceHeader balance={wallet.balance} />}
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

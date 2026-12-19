import { useCallback, useState, type ReactNode } from 'react';

import { AppRefreshControl, AppSpinner, EmptyState, SkeletonCardList } from '@/components/feedback';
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
  AppPressable,
  AppText,
  AppView,
  Button,
  Divider,
  Icon,
  IconBadge,
  QrScanIcon,
  StatusTag,
  type IconName,
} from '@/components/ui';
import type { ThemeColor } from '@/theme/use-theme-color';
import { cn } from '@/utils/cn';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { getErrorMessage } from '@/utils/error';
import { formatFare } from '@/utils/format';
import { enterFromBelow, listItemEnter } from '@/theme/motion';
import { ONLINE_PAYMENTS_ENABLED } from '@/constants/env';
import { useTranslation } from '@/lib/i18n';
import { goBack, useFocusEffect, useIsFocused, useRouter } from '@/services/navigation';
import { usePendingTopup } from '@/features/payments';
import { useWallet } from '@/features/wallet/api/use-wallet-queries';

import { TransactionRow } from '../components/transaction-row';
import { TripStatusStrip } from '@/features/orders';
import { loadLastPaymentMode, type PaymentModeId } from '@/features/trip';

type WalletMethodParam = 'online' | 'cash' | 'upi';

function PaymentMethodRow({
  icon,
  customIcon,
  tone,
  tint,
  label,
  subtitle,
  isDefault = false,
  isLast = false,
  onPress,
}: {
  icon?: IconName;
  customIcon?: ReactNode;
  tone: ThemeColor;
  tint: string;
  label: string;
  subtitle: string;
  isDefault?: boolean;
  isLast?: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  return (
    <AppView>
      <AppPressable
        onPress={onPress}
        pressScale={0.99}
        accessibilityRole="button"
        accessibilityLabel={`${label}. ${subtitle}`}
        className="flex-row items-center py-3.5 active:opacity-75"
      >
        {customIcon ? (
          <AppView center className={cn('mr-4 size-11 shrink-0 rounded-xl', tint)}>
            {customIcon}
          </AppView>
        ) : icon ? (
          <IconBadge
            name={icon}
            tone={tone}
            iconSize={20}
            className={cn('mr-4 size-11 shrink-0 rounded-xl', tint)}
          />
        ) : null}
        <AppView className="min-w-0 flex-1 pr-2">
          <AppView row className="items-center gap-2">
            <AppText className="text-label-md font-medium text-foreground">{label}</AppText>
            {isDefault ? <StatusTag label={t('common.default')} tone="brand" /> : null}
          </AppView>
          <AppText className="mt-0.5 text-label-sm text-muted">{subtitle}</AppText>
        </AppView>
        <Icon name="chevron.right" size={18} tone="muted" />
      </AppPressable>
      {!isLast ? <Divider className="ml-[60px]" /> : null}
    </AppView>
  );
}

/**
 * The top of Wallet: a brand credits card (with Add money when online payment is on), the payment
 * methods trips accept (each opening its detail page), then the "Transactions" heading.
 */
function WalletBalanceHeader({
  availableBalance,
  onHold,
  defaultModeId,
  onAddMoney,
  onOpenMethod,
}: {
  availableBalance: number;
  onHold: number;
  defaultModeId: PaymentModeId;
  onAddMoney?: () => void;
  onOpenMethod: (method: WalletMethodParam) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <AnimatedView entering={enterFromBelow(0)}>
        <AppView className="min-h-[190px] justify-between rounded-3xl bg-brand p-6 shadow-card-elevated">
          <AppView>
            <AppText className="text-label-md font-medium text-brand-foreground/85">
              {t('wallet.credits')}
            </AppText>
            <AppText
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              className="mt-2 text-heading-xxl font-bold tabular-nums tracking-tight text-brand-foreground"
            >
              {formatFare(availableBalance)}
            </AppText>
            {onHold > 0 ? (
              <AppView
                row
                className="mt-2.5 self-start items-center gap-1.5 rounded-full bg-brand-foreground/15 px-3 py-1"
              >
                <Icon name="lock.fill" size={12} tone="brand-foreground" />
                <AppText className="text-label-xs font-semibold tabular-nums text-brand-foreground">
                  {t('wallet.onHoldForBookings', { amount: formatFare(onHold) })}
                </AppText>
              </AppView>
            ) : null}
          </AppView>
          <AppView className="mt-6">
            <AppText className="text-label-sm text-brand-foreground/80">
              {onAddMoney ? t('wallet.refundsHint') : t('wallet.refundsHintOnly')}
            </AppText>
            {onAddMoney ? (
              <ActionPill
                label={t('wallet.addMoney')}
                icon="plus"
                iconTone="brand"
                variant="surface"
                size="md"
                accessibilityLabel={t('wallet.addMoneyCta')}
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
          {t('wallet.paymentMethods')}
        </AppText>
        {onAddMoney ? (
          <PaymentMethodRow
            icon="globe"
            tone="brand"
            tint="bg-brand-soft"
            label={t('wallet.payOnline')}
            subtitle={t('wallet.payOnlineSubtitle')}
            isDefault={defaultModeId === 'ONLINE'}
            onPress={() => onOpenMethod('online')}
          />
        ) : null}
        <PaymentMethodRow
          icon="banknote"
          tone="success"
          tint="bg-success/15"
          label={t('wallet.cash')}
          subtitle={t('wallet.cashSubtitle')}
          isDefault={defaultModeId === 'CASH'}
          onPress={() => onOpenMethod('cash')}
        />
        <PaymentMethodRow
          customIcon={<QrScanIcon size={20} tone="brand" />}
          tone="brand"
          tint="bg-brand-soft"
          label={t('wallet.upiScanPay')}
          subtitle={t('wallet.upiScanPaySubtitle')}
          isDefault={defaultModeId === 'UPI'}
          onPress={() => onOpenMethod('upi')}
          isLast
        />
      </AnimatedView>

      <AppText
        accessibilityRole="header"
        className="mb-3 mt-8 text-heading-sm font-bold tracking-tight text-foreground"
      >
        {t('wallet.transactions')}
      </AppText>
    </>
  );
}

export function WalletScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const { t } = useTranslation();
  const walletQuery = useWallet();
  const refetchWallet = walletQuery.refetch;
  const { pendingTopup, refreshPendingTopup } = usePendingTopup(isFocused);
  const [defaultModeId, setDefaultModeId] = useState<PaymentModeId>(() => loadLastPaymentMode().id);

  useFocusEffect(
    useCallback(() => {
      setDefaultModeId(loadLastPaymentMode().id);
      void refetchWallet();
      refreshPendingTopup();
    }, [refetchWallet, refreshPendingTopup]),
  );

  const wallet = walletQuery.data;
  const { scrollY, scrollRef, onScroll } = useLargeTitle();
  const onAddMoney = ONLINE_PAYMENTS_ENABLED ? () => router.push('/add-money') : undefined;
  const onOpenMethod = (method: WalletMethodParam) =>
    router.push({ pathname: '/payment-method', params: { method } });
  const { refreshing, refresh } = usePullToRefresh();
  const onRefresh = () => {
    refreshPendingTopup();
    void refresh(() => Promise.all([refetchWallet({ throwOnError: true })]));
  };

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar title={t('wallet.title')} scrollY={scrollY} onBack={() => goBack(router)} />
      {walletQuery.isPending || walletQuery.isError || !wallet ? (
        <AppView className="px-4">
          <LargeTitle title={t('wallet.title')} className="mb-2 px-1" />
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
          <Button label={t('common.tryAgain')} size="md" onPress={() => walletQuery.refetch()} />
        </AppView>
      ) : (
        <LargeTitleScrollView
          scrollRef={scrollRef}
          onScroll={onScroll}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerClassName="px-4 pb-safe-offset-6"
        >
          <LargeTitle title={t('wallet.title')} className="mb-2 px-1" />
          <TripStatusStrip className="-mx-4" />
          <AppView className="pt-2">
            {pendingTopup ? (
              <AnimatedView entering={enterFromBelow(0)} className="mb-3">
                <AppPressable
                  onPress={() =>
                    router.push({
                      pathname: '/payment-status',
                      params: {
                        paymentId: pendingTopup.paymentId,
                        mode: 'verify',
                        for: 'topup',
                        amount: String(pendingTopup.amount),
                        ...(pendingTopup.returnTo ? { returnTo: pendingTopup.returnTo } : {}),
                      },
                    })
                  }
                  pressScale={0.99}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('wallet.pendingTopupTitle', { amount: formatFare(pendingTopup.amount) })}. ${t('wallet.pendingTopupSubtitle')}`}
                  className="flex-row items-center gap-3 rounded-2xl border border-brand/25 bg-brand-soft/60 px-4 py-3.5 active:opacity-80"
                >
                  <AppView center className="size-9 shrink-0 rounded-full bg-surface">
                    <AppSpinner size="small" tone="brand" />
                  </AppView>
                  <AppView className="min-w-0 flex-1">
                    <AppText className="text-label-md font-semibold text-foreground">
                      {t('wallet.pendingTopupTitle', { amount: formatFare(pendingTopup.amount) })}
                    </AppText>
                    <AppText className="mt-0.5 text-label-xs text-muted">
                      {t('wallet.pendingTopupSubtitle')}
                    </AppText>
                  </AppView>
                  <Icon name="chevron.right" size={16} tone="brand" />
                </AppPressable>
              </AnimatedView>
            ) : null}
            <WalletBalanceHeader
              availableBalance={wallet.availableBalance}
              onHold={wallet.onHold}
              defaultModeId={defaultModeId}
              onAddMoney={onAddMoney}
              onOpenMethod={onOpenMethod}
            />
          </AppView>
          {wallet.transactions.length === 0 ? (
            <AppView className="flex-1 justify-center pb-16">
              <EmptyState
                illustration="wallet"
                title={t('wallet.noTransactionsTitle')}
                subtitle={t('wallet.noTransactionsSubtitle')}
              />
            </AppView>
          ) : (
            wallet.transactions.map((transaction, index) => (
              <AnimatedView key={transaction.id} entering={listItemEnter(index + 1)}>
                <TransactionRow
                  transaction={transaction}
                  onPressOrder={(orderId) =>
                    router.push({ pathname: '/order-tracking', params: { orderId } })
                  }
                />
              </AnimatedView>
            ))
          )}
        </LargeTitleScrollView>
      )}
    </AppView>
  );
}

import { useState } from 'react';

import { SkeletonCardList } from '@/components/feedback';
import {
  AnimatedView,
  AppKeyboardAvoidingView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
  LargeTitleScrollView,
  useAppSafeAreaInsets,
  useLargeTitle,
} from '@/components/layout';
import { AppText, AppView, CloseButton, TextField } from '@/components/ui';
import type { UpiAppId } from '@/constants/payment-logos';
import { ONLINE_PAYMENTS_ENABLED } from '@/constants/env';
import { getOrderDueNow, useOrder } from '@/features/orders';
import { useWalletBalance } from '@/features/wallet';
import { useTranslation } from '@/lib/i18n';
import { goBack, useLocalSearchParams, useRouter } from '@/services/navigation';
import { enterFromBelow } from '@/theme/motion';
import { ApiError, getErrorMessage } from '@/utils/error';
import { formatFare } from '@/utils/format';

import { useCheckoutOptions } from '../api/use-payment-queries';
import { BankList } from '../components/bank-list';
import { CardOptionSection, CheckoutStateCard } from '../components/card-option-section';
import { PayBar } from '../components/pay-bar';
import { RynoWalletCard } from '../components/ryno-wallet-card';
import { CheckoutSectionHeader, UpiOptionRow } from '../components/upi-app-strip';
import { useCheckout } from '../hooks/use-checkout';
import { useInstalledUpiApps } from '../hooks/use-installed-upi-apps';
import {
  VPA_PATTERN,
  type CheckoutMethod,
  type CheckoutOption,
  type CheckoutTarget,
} from '../payment-types';

type Choice =
  | { kind: 'RYNO_WALLET' }
  | { kind: 'UPI_INTENT'; app?: UpiAppId }
  | { kind: 'UPI_COLLECT' }
  | { kind: 'CARD' }
  | { kind: 'NETBANKING'; option: CheckoutOption }
  | { kind: 'WALLET'; option: CheckoutOption };

const LIST_CARD =
  'overflow-hidden rounded-3xl border border-border/60 bg-surface shadow-card-subtle';
const PADDED_CARD = 'rounded-3xl border border-border/60 bg-surface px-4 shadow-card-subtle';

function toMethod(choice: Choice | null, vpa: string): CheckoutMethod | null {
  if (!choice) return null;
  switch (choice.kind) {
    case 'RYNO_WALLET':
      return { kind: 'RYNO_WALLET' };
    case 'UPI_INTENT':
      return { kind: 'UPI_INTENT', app: choice.app };
    case 'UPI_COLLECT':
      return VPA_PATTERN.test(vpa.trim()) ? { kind: 'UPI_COLLECT', vpa: vpa.trim() } : null;
    case 'CARD':
      return { kind: 'CARD' };
    case 'NETBANKING':
    case 'WALLET':
      return { kind: choice.kind, bankCode: choice.option.code, label: choice.option.label };
  }
}

/**
 * Checkout: our own Easebuzz payment page. One UPI group (apps + UPI ID), then
 * hosted Easebuzz cards, netbanking, and wallets. Pay hands the chosen method to the backend.
 */
export function CheckoutScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useAppSafeAreaInsets();
  const { scrollY, scrollRef, onScroll } = useLargeTitle();
  const params = useLocalSearchParams<{
    for?: string;
    orderId?: string;
    amount?: string;
    paymentId?: string;
    returnTo?: string;
  }>();
  const target: CheckoutTarget =
    params.for === 'topup'
      ? { kind: 'topup', amount: Number(params.amount) || 0 }
      : { kind: 'order', orderId: params.orderId ?? '' };
  const isInvalidTopup =
    target.kind === 'topup' && (!Number.isFinite(target.amount) || target.amount <= 0);
  const orderQuery = useOrder(target.kind === 'order' ? target.orderId : undefined);
  const walletQuery = useWalletBalance(target.kind === 'order');
  const paramAmount = Number(params.amount);
  const amount =
    target.kind === 'topup'
      ? target.amount > 0
        ? target.amount
        : null
      : orderQuery.data
        ? getOrderDueNow(orderQuery.data)
        : Number.isFinite(paramAmount) && paramAmount > 0
          ? paramAmount
          : null;
  const walletBalance =
    target.kind === 'order' ? (walletQuery.data?.availableBalance ?? null) : null;
  const walletOnHold = target.kind === 'order' ? (walletQuery.data?.onHold ?? 0) : 0;
  const orderSplit =
    target.kind === 'order' &&
    orderQuery.data?.paymentSplit &&
    orderQuery.data.paymentSplit.holdStatus !== 'RELEASED' &&
    orderQuery.data.paymentSplit.walletPart > 0
      ? orderQuery.data.paymentSplit
      : null;

  const optionsQuery = useCheckoutOptions(!isInvalidTopup);
  const { pay, isStarting, error, clearError } = useCheckout(
    target,
    params.paymentId,
    params.returnTo,
  );
  const { apps: upiApps, installedIds } = useInstalledUpiApps();
  const [choice, setChoice] = useState<Choice | null>(null);
  const [vpa, setVpa] = useState('');
  const [vpaTouched, setVpaTouched] = useState(false);

  const choose = (next: Choice) => {
    clearError();
    setChoice(next);
  };
  const canPayWithWallet =
    target.kind === 'order' &&
    walletBalance !== null &&
    amount !== null &&
    amount > 0 &&
    walletBalance >= amount;
  const method = choice?.kind === 'RYNO_WALLET' && !canPayWithWallet ? null : toMethod(choice, vpa);
  const vpaError =
    choice?.kind === 'UPI_COLLECT' && vpaTouched && !VPA_PATTERN.test(vpa.trim())
      ? t('payment.upiIdError')
      : undefined;
  const options = optionsQuery.data;
  const hasOnlineMethod = Boolean(
    options &&
    (options.upiIntent ||
      options.upiCollect ||
      options.cards ||
      options.netbanking.length > 0 ||
      options.wallets.length > 0),
  );
  const selectedUpiApp = choice?.kind === 'UPI_INTENT' ? choice.app : null;
  const selectedBank = choice?.kind === 'NETBANKING' ? choice.option.code : null;
  const selectedWallet = choice?.kind === 'WALLET' ? choice.option.code : null;
  const title =
    amount !== null
      ? t('payment.payAmount', { amount: formatFare(amount) })
      : t('payment.payTitle');

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar
        title={title}
        scrollY={scrollY}
        leading={<CloseButton onPress={() => goBack(router)} />}
      />

      <AppKeyboardAvoidingView className="flex-1" keyboardVerticalOffset={-insets.bottom}>
        <LargeTitleScrollView
          scrollRef={scrollRef}
          onScroll={onScroll}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="px-5 pb-8"
        >
          <LargeTitle title={title} />
          <AppText className="mt-1 text-label-md text-muted">
            {target.kind === 'topup'
              ? t('payment.forTopup')
              : orderSplit
                ? t('payment.forTripRemainder', {
                    wallet: formatFare(orderSplit.walletPart),
                    cash: formatFare(orderSplit.cashPart),
                  })
                : t('payment.forTrip')}
          </AppText>

          {target.kind === 'order' ? (
            <AnimatedView entering={enterFromBelow(0)}>
              <RynoWalletCard
                balance={walletBalance}
                onHold={walletOnHold}
                amount={amount}
                isLoading={walletQuery.isPending}
                selected={choice?.kind === 'RYNO_WALLET'}
                onSelect={() => choose({ kind: 'RYNO_WALLET' })}
                onAddMoney={ONLINE_PAYMENTS_ENABLED ? () => router.push('/add-money') : undefined}
              />
            </AnimatedView>
          ) : null}

          {isInvalidTopup ? (
            <CheckoutStateCard
              title={t('payment.invalidTopupTitle')}
              body={t('payment.invalidTopupBody')}
              actionLabel={t('common.goBack')}
              onAction={() => goBack(router)}
            />
          ) : optionsQuery.isPending ? (
            <AppView className="mt-8">
              <SkeletonCardList count={3} />
            </AppView>
          ) : optionsQuery.isError || !options ? (
            <CheckoutStateCard
              title={t('payment.onlineUnavailableTitle')}
              body={
                optionsQuery.error instanceof ApiError && optionsQuery.error.status === 404
                  ? t('payment.onlineComingSoonBody')
                  : getErrorMessage(optionsQuery.error)
              }
              actionLabel={t('common.tryAgain')}
              onAction={() => void optionsQuery.refetch()}
            />
          ) : !hasOnlineMethod ? (
            <CheckoutStateCard
              title={t('payment.noMethodsTitle')}
              body={
                target.kind === 'order'
                  ? t('payment.noMethodsOrderBody')
                  : t('payment.noMethodsTopupBody')
              }
              actionLabel={t('payment.refreshOptions')}
              onAction={() => void optionsQuery.refetch()}
            />
          ) : (
            <>
              {options.upiIntent || options.upiCollect ? (
                <AnimatedView entering={enterFromBelow(0)}>
                  <CheckoutSectionHeader title={t('payment.upi')} />
                  <AppView className={LIST_CARD}>
                    {options.upiIntent
                      ? upiApps.map((app, index) => (
                          <UpiOptionRow
                            key={app.id}
                            logo={app.id}
                            title={app.label}
                            subtitle={
                              installedIds.has(app.id) ? t('payment.installedOnPhone') : undefined
                            }
                            selected={selectedUpiApp === app.id}
                            isLast={!options.upiCollect && index === upiApps.length - 1}
                            onPress={() => choose({ kind: 'UPI_INTENT', app: app.id })}
                          />
                        ))
                      : null}
                    {options.upiCollect ? (
                      <UpiOptionRow
                        logo="upi"
                        title={t('payment.addNewUpiId')}
                        subtitle={
                          choice?.kind === 'UPI_COLLECT' ? t('payment.upiCollectHint') : undefined
                        }
                        actionLabel={t('common.add')}
                        selected={choice?.kind === 'UPI_COLLECT'}
                        isLast
                        onPress={() => choose({ kind: 'UPI_COLLECT' })}
                      >
                        <TextField
                          variant="outlined"
                          value={vpa}
                          onChangeText={(text) => {
                            clearError();
                            setVpa(text);
                          }}
                          onBlur={() => setVpaTouched(true)}
                          placeholder={t('payment.upiIdPlaceholder')}
                          accessibilityLabel={t('payment.upiIdLabel')}
                          autoCapitalize="none"
                          autoCorrect={false}
                          keyboardType="email-address"
                          error={vpaError}
                        />
                      </UpiOptionRow>
                    ) : null}
                  </AppView>
                </AnimatedView>
              ) : null}

              <CardOptionSection
                enabled={options.cards}
                selected={choice?.kind === 'CARD'}
                onSelect={() => choose({ kind: 'CARD' })}
              />

              {options.netbanking.length > 0 ? (
                <AnimatedView entering={enterFromBelow(3)}>
                  <CheckoutSectionHeader title={t('payment.netbanking')} />
                  <AppView className={PADDED_CARD}>
                    <BankList
                      options={options.netbanking}
                      selectedCode={selectedBank}
                      onSelect={(option) => choose({ kind: 'NETBANKING', option })}
                      allLabel={t('payment.allBanks')}
                      searchPlaceholder={t('payment.searchBanks')}
                      rowSubtitle={t('payment.bankRowSubtitle')}
                    />
                  </AppView>
                </AnimatedView>
              ) : null}

              {options.wallets.length > 0 ? (
                <AnimatedView entering={enterFromBelow(4)}>
                  <CheckoutSectionHeader title={t('payment.wallets')} />
                  <AppView className={PADDED_CARD}>
                    <BankList
                      options={options.wallets}
                      selectedCode={selectedWallet}
                      onSelect={(option) => choose({ kind: 'WALLET', option })}
                      allLabel={t('payment.allWallets')}
                      searchPlaceholder={t('payment.searchWallets')}
                      rowSubtitle={t('payment.walletRowSubtitle')}
                    />
                  </AppView>
                </AnimatedView>
              ) : null}
            </>
          )}
        </LargeTitleScrollView>

        {!isInvalidTopup &&
        amount !== null &&
        amount > 0 &&
        (hasOnlineMethod || choice?.kind === 'RYNO_WALLET') ? (
          <PayBar
            amount={amount}
            disabled={method === null}
            loading={isStarting}
            error={error}
            securityNote={
              choice?.kind === 'RYNO_WALLET'
                ? t('payment.instantFromCredits')
                : t('wallet.securedByEasebuzz')
            }
            onPay={() => {
              if (choice?.kind === 'UPI_COLLECT') setVpaTouched(true);
              if (method) void pay(method);
            }}
          />
        ) : null}
      </AppKeyboardAvoidingView>
    </AppView>
  );
}

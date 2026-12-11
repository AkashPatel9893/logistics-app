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
import { AppText, AppView, Button, CloseButton, TextField } from '@/components/ui';
import { enterFromBelow } from '@/theme/motion';
import { formatFare } from '@/utils/format';
import { ApiError, getErrorMessage } from '@/utils/error';
import { goBack, useLocalSearchParams, useRouter } from '@/services/navigation';
import { useOrder } from '@/features/orders';

import { useCheckoutOptions } from '../api/use-payment-queries';
import { BankList } from '../components/bank-list';
import { MethodRow } from '../components/method-row';
import { PayBar } from '../components/pay-bar';
import { UpiAppStrip, type UpiAppId } from '../components/upi-app-strip';
import { useCheckout } from '../hooks/use-checkout';
import {
  VPA_PATTERN,
  type CheckoutMethod,
  type CheckoutOption,
  type CheckoutTarget,
} from '../payment-types';

type Choice =
  | { kind: 'UPI_INTENT' }
  | { kind: 'UPI_COLLECT' }
  | { kind: 'NETBANKING'; option: CheckoutOption }
  | { kind: 'WALLET'; option: CheckoutOption };

function Section({ title, index }: { title: string; index: number }) {
  return (
    <AnimatedView entering={enterFromBelow(index)}>
      <AppText
        accessibilityRole="header"
        className="mb-2.5 mt-6 px-1 text-label-lg font-bold tracking-tight text-foreground"
      >
        {title}
      </AppText>
    </AnimatedView>
  );
}

const CARD = 'rounded-3xl border border-border/60 bg-surface px-4 shadow-card-subtle';

function toMethod(choice: Choice | null, vpa: string): CheckoutMethod | null {
  if (!choice) return null;
  switch (choice.kind) {
    case 'UPI_INTENT':
      return { kind: 'UPI_INTENT' };
    case 'UPI_COLLECT':
      return VPA_PATTERN.test(vpa.trim()) ? { kind: 'UPI_COLLECT', vpa: vpa.trim() } : null;
    case 'NETBANKING':
    case 'WALLET':
      return { kind: choice.kind, bankCode: choice.option.code, label: choice.option.label };
  }
}

/**
 * Checkout: our own Easebuzz payment page. The total, then UPI (any UPI app or a UPI ID),
 * netbanking, wallets and (later) cards. Pay hands the chosen method to the backend.
 */
export function CheckoutScreen() {
  const router = useRouter();
  const insets = useAppSafeAreaInsets();
  const { scrollY, scrollRef, onScroll } = useLargeTitle();
  const params = useLocalSearchParams<{ for?: string; orderId?: string; amount?: string }>();
  const target: CheckoutTarget =
    params.for === 'topup'
      ? { kind: 'topup', amount: Number(params.amount) || 0 }
      : { kind: 'order', orderId: params.orderId ?? '' };
  const orderQuery = useOrder(target.kind === 'order' ? target.orderId : undefined);
  const amount =
    target.kind === 'topup' ? target.amount : (orderQuery.data?.pricing.payable ?? null);

  const optionsQuery = useCheckoutOptions();
  const { pay, isStarting, error, clearError } = useCheckout(target);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [selectedUpiApp, setSelectedUpiApp] = useState<UpiAppId | null>(null);
  const [vpa, setVpa] = useState('');
  const [vpaTouched, setVpaTouched] = useState(false);

  const choose = (next: Choice, upiApp: UpiAppId | null = null) => {
    clearError();
    setChoice(next);
    setSelectedUpiApp(next.kind === 'UPI_INTENT' ? upiApp : null);
  };
  const method = toMethod(choice, vpa);
  const vpaError =
    choice?.kind === 'UPI_COLLECT' && vpaTouched && !VPA_PATTERN.test(vpa.trim())
      ? 'Enter a UPI ID like name@bank'
      : undefined;
  const options = optionsQuery.data;
  const selectedBank = choice?.kind === 'NETBANKING' ? choice.option.code : null;
  const selectedWallet = choice?.kind === 'WALLET' ? choice.option.code : null;
  const title = amount !== null ? `Pay ${formatFare(amount)}` : 'Pay';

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
            {target.kind === 'topup' ? 'Added to your Ryno credits' : 'For your Ryno trip'}
          </AppText>

          {optionsQuery.isPending ? (
            <AppView className="mt-8">
              <SkeletonCardList count={3} />
            </AppView>
          ) : optionsQuery.isError || !options ? (
            <AppView className="mt-10 items-center rounded-2xl bg-surface-muted p-6">
              <AppText className="text-center text-label-md font-semibold text-foreground">
                Online payment isn&apos;t available right now
              </AppText>
              <AppText className="mb-4 mt-1 text-center text-label-sm text-muted">
                {optionsQuery.error instanceof ApiError && optionsQuery.error.status === 404
                  ? 'Online payment is coming soon. You can still pay after delivery.'
                  : getErrorMessage(optionsQuery.error)}
              </AppText>
              <Button label="Try again" size="md" onPress={() => optionsQuery.refetch()} />
            </AppView>
          ) : (
            <>
              {options.upiIntent || options.upiCollect ? (
                <>
                  <Section title="UPI" index={0} />
                  <AppView className={CARD}>
                    {options.upiIntent ? (
                      <>
                        <MethodRow
                          title="Pay by Any UPI app"
                          subtitle="GPay, PhonePe, CRED UPI, Paytm & BHIM"
                          icon="smartphone"
                          tone="brand"
                          tint="bg-brand-soft"
                          selected={choice?.kind === 'UPI_INTENT'}
                          isLast
                          onPress={() => choose({ kind: 'UPI_INTENT' }, selectedUpiApp)}
                        />
                        <UpiAppStrip
                          selectedApp={choice?.kind === 'UPI_INTENT' ? selectedUpiApp : null}
                          onSelectApp={(app) => choose({ kind: 'UPI_INTENT' }, app)}
                        />
                      </>
                    ) : null}
                    {options.upiCollect ? (
                      <AppView
                        className={options.upiIntent ? 'border-t border-divider' : undefined}
                      >
                        <MethodRow
                          title="UPI ID"
                          subtitle="Get a payment request in your UPI app"
                          icon="indian-rupee"
                          tone="brand"
                          tint="bg-brand-soft"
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
                            placeholder="name@bank"
                            accessibilityLabel="UPI ID"
                            autoCapitalize="none"
                            autoCorrect={false}
                            keyboardType="email-address"
                            error={vpaError}
                          />
                        </MethodRow>
                      </AppView>
                    ) : null}
                  </AppView>
                </>
              ) : null}

              {options.netbanking.length > 0 ? (
                <>
                  <Section title="Netbanking" index={1} />
                  <AppView className={CARD}>
                    <BankList
                      options={options.netbanking}
                      selectedCode={selectedBank}
                      onSelect={(option) => choose({ kind: 'NETBANKING', option })}
                      allLabel="All banks"
                      searchPlaceholder="Search banks"
                      rowSubtitle="Log in on your bank's secure page"
                    />
                  </AppView>
                </>
              ) : null}

              {options.wallets.length > 0 ? (
                <>
                  <Section title="Wallets" index={2} />
                  <AppView className={CARD}>
                    <BankList
                      options={options.wallets}
                      selectedCode={selectedWallet}
                      onSelect={(option) => choose({ kind: 'WALLET', option })}
                      allLabel="All wallets"
                      searchPlaceholder="Search wallets"
                      rowSubtitle="Log in to your wallet to pay"
                    />
                  </AppView>
                </>
              ) : null}

              <Section title="Debit / Credit Cards" index={3} />
              <AppView className={CARD}>
                <MethodRow
                  title="Credit or debit card"
                  subtitle="Coming soon"
                  icon="credit-card"
                  tone="brand"
                  tint="bg-brand-soft"
                  selected={false}
                  disabled
                  isLast
                  onPress={() => undefined}
                />
              </AppView>
            </>
          )}
        </LargeTitleScrollView>

        {options && amount !== null ? (
          <PayBar
            amount={amount}
            disabled={method === null}
            loading={isStarting}
            error={error}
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

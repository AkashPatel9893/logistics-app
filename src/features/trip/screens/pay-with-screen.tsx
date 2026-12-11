import {
  AnimatedView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
  LargeTitleScrollView,
  useLargeTitle,
} from '@/components/layout';
import {
  AppPressable,
  AppText,
  AppView,
  CloseButton,
  Divider,
  Icon,
  IconBadge,
  QrScanIcon,
  RadioIndicator,
} from '@/components/ui';
import { ONLINE_PAYMENTS_ENABLED } from '@/constants/env';
import { useWallet } from '@/features/wallet';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';
import { enterFromBelow } from '@/theme/motion';
import { goBack, useRouter } from '@/services/navigation';

import {
  loadLastPaymentMode,
  PAYMENT_MODES,
  saveLastPaymentMode,
  type PaymentMode,
} from '../payment-mode';

const CARD = 'overflow-hidden rounded-3xl border border-border/60 bg-surface shadow-card-subtle';

const METHOD_STYLE: Record<
  PaymentMode['id'],
  { title: string; tint: string; tone: 'brand' | 'success' | 'foreground' }
> = {
  ONLINE: { title: 'Pay online now', tint: 'bg-brand-soft', tone: 'brand' },
  UPI: { title: 'UPI Scan and Pay', tint: 'bg-brand-soft', tone: 'brand' },
  CASH: { title: 'Cash', tint: 'bg-success/15', tone: 'success' },
};

const GROUPS: { when: PaymentMode['when']; title: string }[] = [
  { when: 'now', title: 'Pay now' },
  { when: 'after', title: 'Pay after delivery' },
];

function MethodOption({
  mode,
  selected,
  isLast,
  onPress,
}: {
  mode: PaymentMode;
  selected: boolean;
  isLast: boolean;
  onPress: () => void;
}) {
  const style = METHOD_STYLE[mode.id];
  return (
    <AppView className={cn(selected && 'bg-brand-soft/45')}>
      <AppPressable
        onPress={onPress}
        pressScale={0.99}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={`${style.title}. ${mode.hint}`}
        className="flex-row items-center px-4 py-4 active:bg-surface-muted/60"
      >
        {mode.id === 'UPI' ? (
          <AppView center className={cn('mr-3.5 size-11 shrink-0 rounded-xl', style.tint)}>
            <QrScanIcon size={20} tone="brand" />
          </AppView>
        ) : (
          <IconBadge
            name={mode.icon}
            size="lg"
            shape="rounded"
            tone={style.tone}
            iconSize={20}
            className={cn('mr-3.5 shrink-0', style.tint)}
          />
        )}
        <AppView className="min-w-0 flex-1 pr-3">
          <AppText className="text-label-md font-semibold text-foreground">{style.title}</AppText>
          <AppText className="mt-0.5 text-label-sm text-muted">{mode.hint}</AppText>
        </AppView>
        <RadioIndicator selected={selected} />
      </AppPressable>
      {!isLast ? <Divider className="ml-[74px]" /> : null}
    </AppView>
  );
}

/**
 * "Pay with", opened from the payment pill on Review booking: a close button, a large title and
 * the payment methods, grouped into paying online now (Easebuzz, when prepaid is on) and paying
 * after delivery. Tapping one saves it and closes the page (Review booking reads it back).
 */
export function PayWithScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { scrollY, scrollRef, onScroll } = useLargeTitle();
  const walletQuery = useWallet(ONLINE_PAYMENTS_ENABLED);
  const current = loadLastPaymentMode();
  const hasOnline = PAYMENT_MODES.some((mode) => mode.when === 'now');
  // UPI before cash, like the reference.
  const sorted = [...PAYMENT_MODES].sort((a) => (a.id === 'UPI' ? -1 : 1));
  const balance = walletQuery.data?.balance ?? null;

  const choose = (mode: PaymentMode) => {
    saveLastPaymentMode(mode);
    goBack(router);
  };

  let sectionIndex = 0;
  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar
        title={t('payWith.title')}
        scrollY={scrollY}
        leading={<CloseButton onPress={() => goBack(router)} />}
      />

      <LargeTitleScrollView
        scrollRef={scrollRef}
        onScroll={onScroll}
        contentContainerClassName="px-5 pb-safe-offset-8"
      >
        <LargeTitle title={t('payWith.title')} />

        {GROUPS.map((group) => {
          const modes = sorted.filter((mode) => mode.when === group.when);
          if (modes.length === 0) return null;
          const enterIdx = sectionIndex++;
          const groupTitle = hasOnline
            ? group.when === 'now'
              ? t('payWith.payNow')
              : t('payWith.payAfter')
            : t('wallet.paymentMethods');
          return (
            <AnimatedView key={group.when} entering={enterFromBelow(enterIdx)}>
              <AppText
                accessibilityRole="header"
                className="mb-3 mt-7 text-heading-sm font-bold tracking-tight text-foreground"
              >
                {groupTitle}
              </AppText>
              <AppView className={CARD}>
                {modes.map((mode, i) => (
                  <MethodOption
                    key={mode.id}
                    mode={mode}
                    selected={mode.id === current.id}
                    isLast={i === modes.length - 1}
                    onPress={() => choose(mode)}
                  />
                ))}
              </AppView>
            </AnimatedView>
          );
        })}

        {ONLINE_PAYMENTS_ENABLED ? (
          <AnimatedView entering={enterFromBelow(sectionIndex++)}>
            <AppText
              accessibilityRole="header"
              className="mb-3 mt-7 text-heading-sm font-bold tracking-tight text-foreground"
            >
              {t('wallet.credits')}
            </AppText>
            <AppView className={CARD}>
              <AppPressable
                onPress={() => router.push('/add-money')}
                pressScale={0.99}
                accessibilityRole="button"
                accessibilityLabel={t('wallet.addMoneyCta')}
                className="flex-row items-center px-4 py-4 active:bg-surface-muted/60"
              >
                <IconBadge
                  name="wallet"
                  size="lg"
                  shape="rounded"
                  tone="brand"
                  iconSize={20}
                  className="mr-3.5 shrink-0 bg-brand-soft"
                />
                <AppView className="min-w-0 flex-1 pr-3">
                  <AppText className="text-label-md font-semibold text-foreground">
                    {t('wallet.credits')}
                  </AppText>
                  <AppText numberOfLines={1} className="mt-0.5 text-label-sm text-muted">
                    {balance !== null
                      ? `Available: ${formatFare(balance)} · Pay during or after trip`
                      : 'Top up to pay online during or after your trip'}
                  </AppText>
                </AppView>
                <AppText className="shrink-0 text-label-sm font-bold tracking-wide text-brand">
                  {t('payWith.addMoneyShort')}
                </AppText>
              </AppPressable>
            </AppView>
          </AnimatedView>
        ) : null}

        <AnimatedView entering={enterFromBelow(sectionIndex)}>
          <AppView row className="mt-6 items-start rounded-2xl bg-surface-muted p-4">
            <AppView className="mt-0.5 shrink-0">
              <Icon name="checkmark.shield.fill" size={18} tone="muted" />
            </AppView>
            <AppText className="ml-3 flex-1 text-paragraph-sm text-muted">
              {hasOnline
                ? 'Pay now and we look for a driver once the payment is done. Or pay after delivery — in cash, by scanning the driver’s UPI QR, or online from Order tracking.'
                : ONLINE_PAYMENTS_ENABLED
                  ? 'You pay after delivery — in cash to the driver, by scanning their UPI QR code, or online with UPI / Ryno credits on the tracking screen.'
                  : 'You pay after the delivery is done, in cash to the driver or by scanning their UPI QR code.'}
            </AppText>
          </AppView>
        </AnimatedView>
      </LargeTitleScrollView>
    </AppView>
  );
}

import {
  AnimatedView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
  LargeTitleScrollView,
  useLargeTitle,
} from '@/components/layout';
import { AppImage } from '@/components/media';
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
  StatusTag,
} from '@/components/ui';
import { ONLINE_PAYMENTS_ENABLED } from '@/constants/env';
import { PAYMENT_LOGOS, type UpiAppId } from '@/constants/payment-logos';
import { useWalletBalance } from '@/features/wallet';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { goBack, useRouter } from '@/services/navigation';
import { enterFromBelow } from '@/theme/motion';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';

import {
  loadLastPaymentMode,
  PAYMENT_MODES,
  saveLastPaymentMode,
  type PaymentMode,
} from '../payment-mode';

const CARD = 'overflow-hidden rounded-3xl border border-border/60 bg-surface shadow-card-subtle';

const METHOD_STYLE: Record<
  PaymentMode['id'],
  {
    titleKey: TranslationKey;
    hintKey: TranslationKey;
    tint: string;
    tone: 'brand' | 'success' | 'foreground';
  }
> = {
  ONLINE: {
    titleKey: 'payWith.onlineBeforeTrip',
    hintKey: 'payWith.onlineBeforeTripSubtitle',
    tint: 'bg-brand-soft',
    tone: 'brand',
  },
  UPI: {
    titleKey: 'wallet.upiScanPay',
    hintKey: 'payWith.upiHint',
    tint: 'bg-brand-soft',
    tone: 'brand',
  },
  CASH: {
    titleKey: 'wallet.cash',
    hintKey: 'payWith.cashHint',
    tint: 'bg-success/15',
    tone: 'success',
  },
};

/** Brand marks shown under "UPI Scan and Pay". Display only: nothing here is selectable. */
const SCAN_AND_PAY_APPS: readonly UpiAppId[] = ['phonepe', 'gpay', 'cred', 'amazonpay'];

function UpiAppIcons() {
  return (
    <AppView row className="mt-2 flex-wrap gap-1.5">
      {SCAN_AND_PAY_APPS.map((app) => (
        <AppView
          key={app}
          center
          className="h-7 w-11 overflow-hidden rounded-lg border border-border/80 bg-white px-1 py-0.5"
        >
          <AppImage
            source={PAYMENT_LOGOS[app]}
            contentFit="contain"
            transition={0}
            className="size-full"
          />
        </AppView>
      ))}
    </AppView>
  );
}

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
  const { t } = useTranslation();
  const style = METHOD_STYLE[mode.id];
  const title = t(style.titleKey);
  const hint = t(style.hintKey);
  return (
    <AppView className={cn(selected && 'bg-brand-soft/45')}>
      <AppPressable
        onPress={onPress}
        pressScale={0.99}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={`${title}. ${hint}`}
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
          <AppText className="text-label-md font-semibold text-foreground">{title}</AppText>
          <AppText className="mt-0.5 text-label-sm text-muted">{hint}</AppText>
          {mode.id === 'UPI' ? <UpiAppIcons /> : null}
        </AppView>
        <RadioIndicator selected={selected} />
      </AppPressable>
      {!isLast ? <Divider className="ml-[74px]" /> : null}
    </AppView>
  );
}

/**
 * "Pay with", opened from the payment pill on Review booking: active pay-after-delivery methods
 * (`UPI Scan and Pay` and `Cash`), a disabled "Soon" preview for prepaid online booking, and
 * Ryno credits balance for in-trip/post-delivery online payments.
 */
export function PayWithScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { scrollY, scrollRef, onScroll } = useLargeTitle();
  const walletQuery = useWalletBalance(ONLINE_PAYMENTS_ENABLED);
  const current = loadLastPaymentMode();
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

        <AnimatedView entering={enterFromBelow(sectionIndex++)}>
          <AppText
            accessibilityRole="header"
            className="mb-3 mt-7 text-heading-sm font-bold tracking-tight text-foreground"
          >
            {t('payWith.payAfter')}
          </AppText>
          <AppView className={CARD}>
            {sorted.map((mode, i) => (
              <MethodOption
                key={mode.id}
                mode={mode}
                selected={mode.id === current.id}
                isLast={i === sorted.length - 1}
                onPress={() => choose(mode)}
              />
            ))}
          </AppView>
        </AnimatedView>

        <AnimatedView entering={enterFromBelow(sectionIndex++)}>
          <AppText
            accessibilityRole="header"
            className="mb-3 mt-7 text-heading-sm font-bold tracking-tight text-foreground"
          >
            {t('payWith.payNow')}
          </AppText>
          <AppView className={CARD}>
            <AppView
              row
              accessibilityState={{ disabled: true }}
              accessibilityLabel={`${t('payWith.onlineBeforeTrip')}. ${t('common.soon')}.`}
              className="items-center px-4 py-4 opacity-60"
            >
              <IconBadge
                name="globe"
                size="lg"
                shape="rounded"
                tone="brand"
                iconSize={20}
                className="mr-3.5 shrink-0 bg-brand-soft"
              />
              <AppView className="min-w-0 flex-1 pr-3">
                <AppText className="text-label-md font-semibold text-foreground">
                  {t('payWith.onlineBeforeTrip')}
                </AppText>
                <AppText className="mt-0.5 text-label-sm text-muted">
                  {t('payWith.onlineBeforeTripSubtitle')}
                </AppText>
              </AppView>
              <StatusTag label={t('common.soon')} tone="neutral" />
            </AppView>
          </AppView>
        </AnimatedView>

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
                onPress={() =>
                  router.push({ pathname: '/add-money', params: { returnTo: 'pay-with' } })
                }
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
                      ? t('payWith.creditsAvailableTrip', { amount: formatFare(balance) })
                      : t('payWith.creditsTopUpHint')}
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
              {ONLINE_PAYMENTS_ENABLED ? t('payWith.shieldOnline') : t('payWith.shieldOffline')}
            </AppText>
          </AppView>
        </AnimatedView>
      </LargeTitleScrollView>
    </AppView>
  );
}

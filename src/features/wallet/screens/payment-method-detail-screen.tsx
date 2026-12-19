import { useState } from 'react';

import {
  AnimatedView,
  FocusAwareStatusBar,
  LargeTitleBar,
  LargeTitleScrollView,
  useLargeTitle,
} from '@/components/layout';
import { AppImage } from '@/components/media';
import { AppText, AppView, Button, Icon, QrScanIcon } from '@/components/ui';
import { ALL_UPI_APPS, PAYMENT_LOGOS } from '@/constants/payment-logos';
import { useCheckoutOptions } from '@/features/payments';
import {
  loadLastPaymentMode,
  PAYMENT_MODES,
  saveLastPaymentMode,
  type PaymentModeId,
} from '@/features/trip';
import { useTranslation } from '@/lib/i18n';
import { goBack, useLocalSearchParams, useRouter } from '@/services/navigation';
import { enterFromBelow } from '@/theme/motion';

import { useWalletBalance } from '../api/use-wallet-queries';
import { OnlineMethodsView } from '../components/online-methods-view';

type WalletMethodParam = 'online' | 'cash' | 'upi';

function normalizeMethod(raw: string | undefined): WalletMethodParam {
  if (raw === 'online' || raw === 'upi') return raw;
  return 'cash';
}

function targetModeId(method: WalletMethodParam): PaymentModeId {
  if (method === 'online') return 'ONLINE';
  if (method === 'upi') return 'UPI';
  return 'CASH';
}

function UpiSupportedStrip() {
  const { t } = useTranslation();
  return (
    <AppView className="mt-8">
      <AppText className="mb-3 text-label-xs font-semibold uppercase tracking-[1.2px] text-muted">
        {t('wallet.worksWithUpi')}
      </AppText>
      <AppView row className="flex-wrap gap-2.5">
        {ALL_UPI_APPS.map((app) => (
          <AppView
            key={app.id}
            center
            className="h-10 w-[56px] overflow-hidden rounded-xl border border-border/80 bg-surface px-1.5 py-1 shadow-card-subtle"
          >
            <AppImage
              source={PAYMENT_LOGOS[app.id]}
              contentFit="contain"
              transition={0}
              className="size-full"
            />
          </AppView>
        ))}
      </AppView>
    </AppView>
  );
}

function DefaultStatusBadge() {
  const { t } = useTranslation();
  return (
    <AppView
      row
      center
      className="gap-2 rounded-2xl border border-success/30 bg-success/10 px-4 py-3.5"
    >
      <Icon name="circle-check" size={18} tone="success" />
      <AppText className="text-label-md font-semibold text-success">
        {t('wallet.defaultBadge')}
      </AppText>
    </AppView>
  );
}

/**
 * Detail screens opened from Wallet → Payment methods:
 * - `cash`: Cash explanation + set as default for trips
 * - `upi`: UPI Scan and Pay explanation + supported UPI apps + set as default
 * - `online`: Online payment options (UPI apps, UPI ID, Cards soon, Netbanking & wallets, Ryno credits)
 */
export function PaymentMethodDetailScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ method?: string }>();
  const method = normalizeMethod(params.method);
  const { scrollY, scrollRef, onScroll } = useLargeTitle();

  const [defaultModeId, setDefaultModeId] = useState<PaymentModeId>(() => loadLastPaymentMode().id);
  const isOnline = method === 'online';
  const walletQuery = useWalletBalance(isOnline);
  const optionsQuery = useCheckoutOptions(isOnline);
  const modeId = targetModeId(method);
  const matchingMode = PAYMENT_MODES.find((m) => m.id === modeId) ?? null;
  const isDefault = defaultModeId === modeId;

  const setAsDefault = () => {
    if (!matchingMode) return;
    saveLastPaymentMode(matchingMode);
    setDefaultModeId(matchingMode.id);
  };

  const title =
    method === 'online'
      ? t('wallet.payOnline')
      : method === 'upi'
        ? t('wallet.upiScanPay')
        : t('wallet.cash');

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      {/* The bar draws the visible title; keep it clear of the 48 pt icon beside it (20 + 48 + 16). */}
      <LargeTitleBar
        title={title}
        scrollY={scrollY}
        onBack={() => goBack(router)}
        titleInsetRight={84}
      />

      <LargeTitleScrollView
        scrollRef={scrollRef}
        onScroll={onScroll}
        contentContainerClassName="px-5 pb-10 pt-2"
      >
        <AnimatedView entering={enterFromBelow(0)}>
          <AppView row className="items-center justify-between gap-4">
            {/* Placeholder only (as `LargeTitle`): a visible copy here doubled the title whenever
                the text or display size moved it off the bar's. */}
            <AppText
              accessibilityRole="header"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              className="flex-1 text-heading-xl font-bold tracking-tight text-foreground opacity-0"
            >
              {title}
            </AppText>
            {method === 'cash' ? (
              <AppView center className="size-12 shrink-0 rounded-2xl bg-success/15">
                <Icon name="banknote" size={26} tone="success" />
              </AppView>
            ) : method === 'upi' ? (
              <AppView center className="size-12 shrink-0 rounded-2xl bg-brand-soft">
                <QrScanIcon size={26} tone="brand" />
              </AppView>
            ) : (
              <AppView center className="size-12 shrink-0 rounded-2xl bg-brand-soft">
                <Icon name="globe" size={24} tone="brand" />
              </AppView>
            )}
          </AppView>
        </AnimatedView>

        {method === 'cash' ? (
          <AnimatedView entering={enterFromBelow(1)} className="mt-8">
            <AppText className="text-heading-xs font-bold text-foreground">
              {t('wallet.cashHeading')}
            </AppText>
            <AppText className="mt-2 text-paragraph-md text-muted">{t('wallet.cashBody')}</AppText>
          </AnimatedView>
        ) : method === 'upi' ? (
          <AnimatedView entering={enterFromBelow(1)} className="mt-8">
            <AppText className="text-heading-xs font-bold text-foreground">
              {t('wallet.upiHeading')}
            </AppText>
            <AppText className="mt-2 text-paragraph-md text-muted">{t('wallet.upiBody')}</AppText>
            <UpiSupportedStrip />
          </AnimatedView>
        ) : (
          <AnimatedView entering={enterFromBelow(1)} className="mt-6">
            <AppText className="mb-5 text-paragraph-md text-muted">
              {t('wallet.onlineIntro')}
            </AppText>
            <OnlineMethodsView
              balance={walletQuery.data?.availableBalance ?? null}
              onHold={walletQuery.data?.onHold ?? 0}
              cardsEnabled={optionsQuery.data ? optionsQuery.data.cards : null}
              bankCount={optionsQuery.data?.netbanking.length ?? 0}
              walletCount={optionsQuery.data?.wallets.length ?? 0}
              onAddMoney={() => router.push('/add-money')}
            />
          </AnimatedView>
        )}
      </LargeTitleScrollView>

      <AppView className="border-t border-divider bg-surface px-5 pb-safe-offset-3 pt-3">
        {method === 'online' ? (
          <AppView className="gap-2.5">
            {matchingMode ? (
              isDefault ? (
                <DefaultStatusBadge />
              ) : (
                <Button
                  label={t('wallet.setDefault', { method: title })}
                  variant="primary"
                  size="lg"
                  onPress={setAsDefault}
                />
              )
            ) : null}
            <Button
              label={t('wallet.addMoneyCta')}
              variant={matchingMode && !isDefault ? 'secondary' : 'primary'}
              size="lg"
              onPress={() => router.push('/add-money')}
            />
          </AppView>
        ) : matchingMode ? (
          isDefault ? (
            <DefaultStatusBadge />
          ) : (
            <Button
              label={t('wallet.setDefault', { method: title })}
              variant="primary"
              size="lg"
              onPress={setAsDefault}
            />
          )
        ) : null}
      </AppView>
    </AppView>
  );
}

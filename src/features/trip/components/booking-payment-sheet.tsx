import { BookingSheet } from '@/components/feedback/booking-sheet';
import {
  AppPressable,
  AppText,
  AppView,
  Button,
  Icon,
  IconBadge,
  ToggleSwitch,
} from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import type { PaymentSplitMode } from '@/types/api-models';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';

import { CASH_PAYMENT_MODE, PAYMENT_MODES, type BookingPaymentSelection } from '../payment-mode';
import { PaymentMethodOption } from './payment-method-option';

interface BookingPaymentSheetProps {
  visible: boolean;
  selection: BookingPaymentSelection;
  total: string | null;
  credits?: {
    availableBalance: number | null;
    onHold: number;
    loading: boolean;
    splitMode: PaymentSplitMode | null;
    walletPart: number;
    cashPart: number;
    onAddMoney?: () => void;
  };
  onSelect: (mode: BookingPaymentSelection) => void;
  onConfirm: (mode: BookingPaymentSelection) => void;
  onClose: () => void;
}

export function BookingPaymentSheet({
  visible,
  selection,
  total,
  credits,
  onSelect,
  onConfirm,
  onClose,
}: BookingPaymentSheetProps) {
  const { t } = useTranslation();
  const usingCredits = selection === 'credits';
  const canUseWallet = Boolean(
    credits &&
    (credits.splitMode === 'wallet' || credits.splitMode === 'split') &&
    credits.walletPart > 0,
  );

  const methodLabel =
    selection === 'credits'
      ? credits?.splitMode === 'split'
        ? t('payWith.walletPlusCashLabel')
        : t('wallet.credits')
      : t(selection.id === 'UPI' ? 'wallet.upiScanPay' : 'wallet.cash');

  const footerSubtitle =
    usingCredits && credits
      ? credits.splitMode === 'wallet'
        ? t('payWith.walletFullPreview', { wallet: formatFare(credits.walletPart) })
        : credits.splitMode === 'split'
          ? t('payWith.walletSplitPreview', {
              wallet: formatFare(credits.walletPart),
              cash: formatFare(credits.cashPart),
            })
          : t('payWith.payAfter')
      : t('payWith.payAfter');

  const splitPreviewText = credits
    ? usingCredits && credits.splitMode === 'wallet'
      ? t('payWith.walletFullPreview', { wallet: formatFare(credits.walletPart) })
      : usingCredits && credits.splitMode === 'split'
        ? t('payWith.walletSplitPreview', {
            wallet: formatFare(credits.walletPart),
            cash: formatFare(credits.cashPart),
          })
        : !canUseWallet && credits.availableBalance !== null && total !== null
          ? t('payWith.creditsEmptyHint')
          : null
    : null;

  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      title={t('payWith.title')}
      footer={
        <AppView className="gap-3">
          {total !== null ? (
            <AppView
              row
              accessibilityLiveRegion="polite"
              className="items-center justify-between gap-4"
            >
              <AppView className="min-w-0 flex-1">
                <AppText className="text-label-md font-semibold text-foreground">
                  {methodLabel}
                </AppText>
                <AppText className="text-label-sm text-muted">{footerSubtitle}</AppText>
              </AppView>
              <AppText
                className={cn(
                  'shrink text-heading-sm font-bold tabular-nums',
                  usingCredits ? 'text-brand' : 'text-foreground',
                )}
              >
                {total}
              </AppText>
            </AppView>
          ) : null}
          <Button label={t('common.confirm')} onPress={() => onConfirm(selection)} />
        </AppView>
      }
    >
      <AppView className="gap-3">
        {credits ? (
          <AppView
            className={cn(
              'overflow-hidden rounded-2xl border',
              usingCredits ? 'border-brand/30 bg-brand-soft/40' : 'border-border bg-surface-muted',
            )}
          >
            <AppView row className="items-center gap-3 px-4 pb-3 pt-4">
              <IconBadge
                name="wallet"
                size="lg"
                shape="rounded"
                tone="brand"
                className="shrink-0 bg-brand-soft"
              />
              <AppView className="min-w-0 flex-1 gap-0.5">
                <AppText className="text-label-md font-bold text-foreground">
                  {t('wallet.credits')}
                </AppText>
                <AppText className="text-label-sm tabular-nums text-muted">
                  {credits.availableBalance !== null
                    ? t('payment.creditsAvailableOnly', {
                        amount: formatFare(credits.availableBalance),
                      })
                    : t(credits.loading ? 'payment.checkingBalance' : 'payment.balanceUnavailable')}
                </AppText>
                {credits.onHold > 0 ? (
                  <AppText className="text-label-xs font-medium tabular-nums text-brand">
                    {t('wallet.onHoldForBookings', { amount: formatFare(credits.onHold) })}
                  </AppText>
                ) : null}
              </AppView>
              <ToggleSwitch
                accessibilityLabel={t('wallet.credits')}
                checked={usingCredits}
                disabled={!canUseWallet}
                onChange={(on) => onSelect(on ? 'credits' : CASH_PAYMENT_MODE)}
              />
            </AppView>
            {splitPreviewText ? (
              <AppText
                className={cn(
                  'px-4 pb-3 text-label-sm',
                  canUseWallet ? 'font-medium text-foreground' : 'text-muted',
                )}
              >
                {splitPreviewText}
              </AppText>
            ) : null}
            {credits.onAddMoney ? (
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel={t('wallet.addMoneyCta')}
                onPress={credits.onAddMoney}
                className="min-h-11 flex-row items-center justify-between gap-2 border-t border-divider px-4 py-2.5 active:bg-brand-soft"
              >
                <AppText className="shrink text-label-sm font-semibold text-brand">
                  {t('wallet.addMoney')}
                </AppText>
                <Icon name="chevron.right" size={16} tone="brand" />
              </AppPressable>
            ) : null}
          </AppView>
        ) : null}
        <AppView
          accessibilityRole="radiogroup"
          className="overflow-hidden rounded-2xl border border-border bg-surface"
        >
          {PAYMENT_MODES.map((mode, index) => (
            <PaymentMethodOption
              key={mode.id}
              mode={mode}
              selected={selection !== 'credits' && mode.id === selection.id}
              isLast={index === PAYMENT_MODES.length - 1}
              compact
              onPress={() => onSelect(mode)}
            />
          ))}
        </AppView>
      </AppView>
    </BookingSheet>
  );
}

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
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';

import { CASH_PAYMENT_MODE, PAYMENT_MODES, type BookingPaymentSelection } from '../payment-mode';
import { PaymentMethodOption } from './payment-method-option';

interface BookingPaymentSheetProps {
  visible: boolean;
  selection: BookingPaymentSelection;
  total: string | null;
  credits?: {
    balance: number | null;
    loading: boolean;
    canCoverFare: boolean;
    onAddMoney: () => void;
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

  const methodLabel = t(
    selection === 'credits'
      ? 'wallet.credits'
      : selection.id === 'UPI'
        ? 'wallet.upiScanPay'
        : 'wallet.cash',
  );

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
                <AppText className="text-label-sm text-muted">{t('payWith.payAfter')}</AppText>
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
                  {credits.balance !== null
                    ? t('payment.creditsAvailableOnly', { amount: formatFare(credits.balance) })
                    : t(credits.loading ? 'payment.checkingBalance' : 'payment.balanceUnavailable')}
                </AppText>
              </AppView>
              <ToggleSwitch
                accessibilityLabel={t('wallet.credits')}
                checked={usingCredits}
                disabled={!credits.canCoverFare}
                onChange={(on) => onSelect(on ? 'credits' : CASH_PAYMENT_MODE)}
              />
            </AppView>
            {credits.balance !== null && total !== null && !credits.canCoverFare ? (
              <AppText className="px-4 pb-3 text-label-sm text-muted">
                {t('payWith.creditsFullFareOnly')}
              </AppText>
            ) : null}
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

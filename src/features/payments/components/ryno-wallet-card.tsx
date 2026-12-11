import { AppPressable, AppText, AppView, Icon, RadioIndicator } from '@/components/ui';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';

import { CheckoutSectionHeader } from './upi-app-strip';

export interface RynoWalletCardProps {
  balance: number | null;
  amount: number | null;
  isLoading: boolean;
  selected: boolean;
  onSelect: () => void;
  onAddMoney: () => void;
}

/**
 * Customer Ryno credits payment option for trip orders (`payment_method_type: "WALLET"`).
 * Captures instantly when balance covers the fare; otherwise offers a 1-tap shortcut to add money.
 */
export function RynoWalletCard({
  balance,
  amount,
  isLoading,
  selected,
  onSelect,
  onAddMoney,
}: RynoWalletCardProps) {
  const canPay = balance !== null && amount !== null && balance >= amount;
  const shortfall =
    balance !== null && amount !== null && balance < amount
      ? Math.max(1, Math.ceil(amount - balance))
      : null;

  const subtitle = isLoading
    ? 'Checking your balance…'
    : balance === null
      ? 'Balance unavailable right now'
      : canPay
        ? `Available balance: ${formatFare(balance)} · Instant payment`
        : shortfall !== null
          ? `Available: ${formatFare(balance)} · Add ${formatFare(shortfall)} more`
          : `Available balance: ${formatFare(balance)}`;

  return (
    <AppView>
      <CheckoutSectionHeader title="Ryno credits" />
      <AppView className="overflow-hidden rounded-3xl border border-border/60 bg-surface shadow-card-subtle">
        <AppView className={cn(selected && 'bg-brand-soft/45')}>
          <AppPressable
            onPress={canPay ? onSelect : onAddMoney}
            pressScale={0.99}
            accessibilityRole={canPay ? 'radio' : 'button'}
            accessibilityState={canPay ? { checked: selected } : undefined}
            accessibilityLabel={
              canPay ? 'Pay with Ryno credits' : 'Add money to pay with Ryno credits'
            }
            className="flex-row items-center gap-3.5 px-4 py-3.5 active:bg-surface-muted/60"
          >
            <AppView
              center
              className={cn(
                'h-9 w-[54px] shrink-0 rounded-xl border bg-surface',
                selected ? 'border-brand' : 'border-border/80',
              )}
            >
              <Icon name="wallet" size={20} tone={selected || canPay ? 'brand' : 'muted'} />
            </AppView>
            <AppView className="min-w-0 flex-1">
              <AppText numberOfLines={1} className="text-label-md font-semibold text-foreground">
                Ryno credits
              </AppText>
              <AppText numberOfLines={1} className="mt-0.5 text-label-xs text-muted">
                {subtitle}
              </AppText>
            </AppView>
            {canPay ? (
              selected ? (
                <RadioIndicator selected />
              ) : (
                <Icon name="chevron.right" size={18} tone="muted" />
              )
            ) : !isLoading ? (
              <AppText className="shrink-0 text-label-sm font-bold tracking-wide text-brand">
                ADD MONEY
              </AppText>
            ) : null}
          </AppPressable>
        </AppView>
      </AppView>
    </AppView>
  );
}

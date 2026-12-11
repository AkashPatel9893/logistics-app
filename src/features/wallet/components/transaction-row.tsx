import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import type { WalletTransaction } from '@/types/api-models';
import { cn } from '@/utils/cn';
import { formatFare, formatShortDate } from '@/utils/format';

const KIND_LABELS: Record<string, string> = {
  TOPUP: 'Top-up',
  ORDER_PAYMENT: 'Trip payment',
  REFUND: 'Refund',
  ADJUSTMENT: 'Adjustment',
  REFERRAL: 'Referral bonus',
};

function transactionKindLabel(transaction: WalletTransaction): string {
  const mapped = transaction.rawKind ? KIND_LABELS[transaction.rawKind] : undefined;
  if (mapped) return mapped;
  return transaction.kind === 'credit' ? 'Credit' : 'Debit';
}

export function TransactionRow({
  transaction,
  onPressOrder,
}: {
  transaction: WalletTransaction;
  onPressOrder?: (orderId: string) => void;
}) {
  const isCredit = transaction.kind === 'credit';
  const absAmount = Math.abs(transaction.amount);
  const signedAmount = `${isCredit ? '+' : '-'}₹${absAmount.toFixed(2)}`;
  const kindLabel = transactionKindLabel(transaction);
  const hasBalanceAfter =
    transaction.balanceAfter !== null && transaction.balanceAfter !== undefined;
  const orderId = transaction.orderId ?? null;
  const canOpenOrder = Boolean(orderId && onPressOrder);

  const content = (
    <AppView row className="items-center justify-between">
      <AppView className="mr-3 min-w-0 flex-1">
        <AppText numberOfLines={1} className="text-label-sm font-bold text-foreground">
          {transaction.title}
        </AppText>
        <AppText numberOfLines={1} className="mt-0.5 text-label-xs text-subtle">
          {formatShortDate(transaction.createdAt)} · {kindLabel}
        </AppText>
      </AppView>
      <AppView row className="shrink-0 items-center gap-2">
        <AppView className="items-end">
          <AppText
            className={cn(
              'text-label-sm font-bold tabular-nums',
              isCredit ? 'text-success' : 'text-foreground',
            )}
          >
            {signedAmount}
          </AppText>
          {hasBalanceAfter ? (
            <AppText className="mt-0.5 text-label-xs tabular-nums text-subtle">
              Bal {formatFare(transaction.balanceAfter ?? 0)}
            </AppText>
          ) : null}
        </AppView>
        {canOpenOrder ? <Icon name="chevron.right" size={16} tone="muted" /> : null}
      </AppView>
    </AppView>
  );

  if (canOpenOrder && orderId && onPressOrder) {
    return (
      <AppPressable
        onPress={() => onPressOrder(orderId)}
        pressScale={0.99}
        accessibilityRole="button"
        accessibilityLabel={`${transaction.title}, ${signedAmount}. View trip details`}
        className="mb-3 rounded-2xl bg-surface p-4 active:bg-surface-muted/60"
      >
        {content}
      </AppPressable>
    );
  }

  return <AppView className="mb-3 rounded-2xl bg-surface p-4">{content}</AppView>;
}

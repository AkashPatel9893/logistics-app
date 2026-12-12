import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import type { WalletTransaction } from '@/types/api-models';
import { cn } from '@/utils/cn';
import { formatFare, formatShortDate } from '@/utils/format';

const KIND_LABEL_KEYS: Record<string, TranslationKey> = {
  TOPUP: 'wallet.tx.topup',
  ORDER_PAYMENT: 'wallet.tx.tripPayment',
  REFUND: 'wallet.tx.refund',
  ADJUSTMENT: 'wallet.tx.adjustment',
  REFERRAL: 'wallet.tx.referralBonus',
};

function transactionKindKey(transaction: WalletTransaction): TranslationKey {
  const mapped = transaction.rawKind ? KIND_LABEL_KEYS[transaction.rawKind] : undefined;
  if (mapped) return mapped;
  return transaction.kind === 'credit' ? 'wallet.tx.credit' : 'wallet.tx.debit';
}

export function TransactionRow({
  transaction,
  onPressOrder,
}: {
  transaction: WalletTransaction;
  onPressOrder?: (orderId: string) => void;
}) {
  const { t } = useTranslation();
  const isCredit = transaction.kind === 'credit';
  const absAmount = Math.abs(transaction.amount);
  // Real minus sign; the word joiner (U+2060) keeps the sign and ₹ on one line when text wraps.
  const signedAmount = `${isCredit ? '+' : '−'}\u2060₹${absAmount.toFixed(2)}`;
  const kindLabel = t(transactionKindKey(transaction));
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
              {t('wallet.tx.balanceShort', { amount: formatFare(transaction.balanceAfter ?? 0) })}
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

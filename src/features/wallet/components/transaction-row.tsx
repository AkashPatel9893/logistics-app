import { AppText, AppView } from '@/components/ui';
import { cn } from '@/utils/cn';
import { formatShortDate } from '@/utils/format';
import type { WalletTransaction } from '@/types/api-models';

export function TransactionRow({ transaction }: { transaction: WalletTransaction }) {
  const isCredit = transaction.kind === 'credit';

  return (
    <AppView row className="mb-3 items-start justify-between rounded-2xl bg-surface p-4">
      <AppView className="mr-3 flex-1">
        <AppText numberOfLines={1} className="text-label-sm font-bold text-foreground">
          {transaction.title}
        </AppText>
        <AppText className="mt-0.5 text-label-xs text-subtle">
          {formatShortDate(transaction.createdAt)} · {isCredit ? 'Credit' : 'Debit'}
        </AppText>
      </AppView>
      <AppText
        className={cn(
          'shrink-0 text-label-sm font-bold tabular-nums',
          isCredit ? 'text-success' : 'text-foreground',
        )}
      >
        {isCredit ? '+' : '-'}₹{transaction.amount.toFixed(2)}
      </AppText>
    </AppView>
  );
}

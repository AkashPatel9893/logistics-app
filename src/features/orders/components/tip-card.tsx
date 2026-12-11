import { AppText, AppView, ChoiceChip, Icon } from '@/components/ui';
import { Alert } from '@/services/native/native';
import type { Order } from '@/types/api-models';
import { getErrorMessage } from '@/utils/error';
import { formatFare } from '@/utils/format';

import { useAddTip } from '../hooks/use-order-actions';
import { getOrderPayableTotal } from '../order-amount';

/** While searching: quick extras for the driver (added straight away) and the price so far. */
export function TipCard({ order }: { order: Order }) {
  const addTip = useAddTip();
  const options = order.tipOptions;
  if (!options || options.amounts.length === 0) return null;

  const pendingAmount = addTip.isPending ? addTip.variables?.amount : null;
  const current = getOrderPayableTotal(order);

  return (
    <AppView className="mt-4 rounded-3xl border border-border/60 bg-surface p-4 shadow-card-subtle">
      <AppText className="text-heading-xs font-bold tracking-tight text-foreground">
        Add extra to get a faster pickup
      </AppText>
      <AppView row className="mt-3 flex-wrap items-stretch gap-2">
        {options.amounts.map((amount) => {
          const tooMuch = amount > options.remaining;
          const isSending = pendingAmount === amount;
          return (
            <ChoiceChip
              key={amount}
              label={`+${formatFare(amount)}`}
              selected={isSending}
              loading={isSending}
              disabled={addTip.isPending || tooMuch}
              accessibilityLabel={`Add ${formatFare(amount)} tip`}
              onPress={() =>
                addTip.mutate(
                  { id: order.id, amount },
                  {
                    onError: (error) => Alert.alert('Could not add tip', getErrorMessage(error)),
                  },
                )
              }
              className="min-w-[28%] flex-1 px-2"
              textClassName="tabular-nums"
            />
          );
        })}
      </AppView>
      {current != null ? (
        <AppView row className="mt-4 flex-wrap items-center gap-x-2 gap-y-1">
          <Icon name="banknote" size={16} tone="foreground" />
          <AppText className="text-label-md text-foreground">
            Current price{'  '}
            <AppText className="text-label-md font-semibold tabular-nums text-foreground">
              {formatFare(current)}
            </AppText>
          </AppText>
          {order.tipTotal > 0 ? (
            <AppText className="text-label-sm text-success">
              incl. {formatFare(order.tipTotal)} extra
            </AppText>
          ) : null}
        </AppView>
      ) : null}
      <AppText className="mt-2 text-label-sm text-muted">
        100% of the extra goes to your driver
        {options.remaining < options.maxTotal
          ? `. You can add up to ${formatFare(options.remaining)} more.`
          : '.'}
      </AppText>
    </AppView>
  );
}

import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { getErrorMessage } from '@/utils/error';
import type { Order } from '@/types/api-models';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';
import { Alert } from '@/services/native/native';
import { useAddTip } from '../hooks/use-order-actions';

/** While searching: three quick extras for the driver (added straight away) and the price so far. */
export function TipCard({ order }: { order: Order }) {
  const addTip = useAddTip();
  const options = order.tipOptions;
  if (!options || options.amounts.length === 0) return null;

  const pendingAmount = addTip.isPending ? addTip.variables?.amount : null;
  const current = order.pricing.payable != null ? order.pricing.payable + order.tipTotal : null;

  return (
    <AppView className="mt-4 rounded-3xl border border-border/60 bg-surface p-4 shadow-card-subtle">
      <AppText className="text-heading-xs font-bold tracking-tight text-foreground">
        Add extra to get a faster pickup
      </AppText>
      <AppView row className="mt-3 gap-2">
        {options.amounts.slice(0, 3).map((amount) => {
          const tooMuch = amount > options.remaining;
          return (
            <AppPressable
              key={amount}
              disabled={addTip.isPending || tooMuch}
              onPress={() =>
                addTip.mutate(
                  { id: order.id, amount },
                  {
                    onError: (error) => Alert.alert('Could not add tip', getErrorMessage(error)),
                  },
                )
              }
              pressScale={0.96}
              accessibilityRole="button"
              accessibilityLabel={`Add ${formatFare(amount)} tip`}
              accessibilityState={{ disabled: addTip.isPending || tooMuch }}
              className={cn(
                'h-12 flex-1 items-center justify-center rounded-2xl',
                pendingAmount === amount ? 'bg-brand/15' : 'bg-surface-muted',
                tooMuch && 'opacity-40',
              )}
            >
              <AppText className="text-label-md font-medium text-foreground">
                +{formatFare(amount)}
              </AppText>
            </AppPressable>
          );
        })}
      </AppView>
      {current != null ? (
        <AppView row className="mt-4 items-center gap-2">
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

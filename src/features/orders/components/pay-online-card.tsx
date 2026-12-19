import { AppText, AppView, Button, Icon } from '@/components/ui';
import { formatFare } from '@/utils/format';

/**
 * Pay the fare online (Easebuzz checkout) from the trip sheet: before dispatch for a prepaid trip,
 * or once the goods are delivered. The driver can still take cash after delivery.
 */
export function PayOnlineCard({
  amount,
  prepaid,
  splitNote,
  onPay,
}: {
  amount: number | null;
  prepaid: boolean;
  splitNote?: string | null;
  onPay: () => void;
}) {
  return (
    <AppView className="mt-4 rounded-2xl border border-border p-4">
      <AppView row className="items-center">
        <Icon name="smartphone" size={18} tone="foreground" />
        <AppText className="ml-2 flex-1 text-label-md font-semibold text-foreground">
          {prepaid ? 'Pay to confirm your trip' : 'Pay online'}
        </AppText>
      </AppView>
      {splitNote ? (
        <AppText className="mt-1 text-label-xs font-medium text-brand">{splitNote}</AppText>
      ) : null}
      <AppText className="mt-1 text-paragraph-sm text-muted">
        {prepaid
          ? 'We start looking for a driver once your payment is done.'
          : 'UPI, netbanking or wallet. You can also pay the driver in cash.'}
      </AppText>
      <Button
        label={amount !== null ? `Pay ${formatFare(amount)}` : 'Pay now'}
        variant="primary"
        size="md"
        className="mt-3"
        onPress={onPay}
      />
    </AppView>
  );
}

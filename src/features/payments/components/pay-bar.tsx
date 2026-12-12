import { AppText, AppView, Button, Icon } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { formatFare } from '@/utils/format';

/** The sticky bottom of Checkout: the total only (never a breakdown) and the black Pay button. */
export function PayBar({
  amount,
  disabled,
  loading,
  error,
  securityNote,
  onPay,
}: {
  amount: number;
  disabled: boolean;
  loading: boolean;
  error: string | null;
  securityNote?: string;
  onPay: () => void;
}) {
  const { t } = useTranslation();
  return (
    <AppView className="border-t border-divider bg-surface px-5 pb-safe-offset-3 pt-3">
      {error ? (
        <AppView row className="mb-3 items-start rounded-2xl bg-danger-soft p-3">
          <AppView className="mt-0.5 shrink-0">
            <Icon name="circle-alert" size={18} tone="danger" />
          </AppView>
          <AppText className="ml-2 flex-1 text-paragraph-sm text-foreground">{error}</AppText>
        </AppView>
      ) : null}
      <Button
        label={t('payment.proceedToPay', { amount: formatFare(amount) })}
        variant="primary"
        size="lg"
        loading={loading}
        disabled={disabled || loading}
        onPress={onPay}
      />
      <AppView row className="mt-3 items-center justify-center">
        <Icon name="lock" size={13} tone="muted" />
        <AppText className="ml-1.5 shrink text-label-xs text-muted">
          {securityNote ?? t('wallet.securedByEasebuzz')}
        </AppText>
      </AppView>
    </AppView>
  );
}

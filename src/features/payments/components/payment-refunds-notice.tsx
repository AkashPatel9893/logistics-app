import { AppText, AppView, Icon } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { formatFare } from '@/utils/format';

import type { PaymentRefund } from '../payment-types';

/** Renders automatic/duplicate-capture refund notices attached to a payment record. */
export function PaymentRefundsNotice({ refunds }: { refunds: readonly PaymentRefund[] }) {
  const { t } = useTranslation();
  if (refunds.length === 0) return null;

  return (
    <AppView className="mt-4 w-full gap-2">
      {refunds.map((refund) => {
        const isDuplicate = refund.kind.toUpperCase() === 'DUPLICATE_CAPTURE';
        const isCompleted = refund.status.toUpperCase() === 'COMPLETED';
        const title = isDuplicate
          ? t('payment.status.duplicateRefundTitle')
          : isCompleted
            ? t('order.claim.refundCompleted')
            : t('order.claim.refundProcessing');
        const body = isDuplicate
          ? t('payment.status.duplicateRefundBody', { amount: formatFare(refund.amount) })
          : t('payment.status.refundBody', { amount: formatFare(refund.amount) });

        return (
          <AppView
            key={refund.id}
            row
            className="items-start gap-2.5 rounded-2xl border border-brand/25 bg-brand-soft/50 px-3.5 py-3"
          >
            <Icon name="info.circle" size={16} tone="brand" />
            <AppView className="flex-1">
              <AppText className="text-label-sm font-semibold text-foreground">{title}</AppText>
              <AppText className="mt-0.5 text-label-xs text-muted">{body}</AppText>
              {refund.refundReference ? (
                <AppText className="mt-1 text-label-xs tabular-nums text-muted">
                  {t('payment.status.refLabel', { ref: refund.refundReference })}
                </AppText>
              ) : null}
            </AppView>
          </AppView>
        );
      })}
    </AppView>
  );
}

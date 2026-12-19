import type { IconName } from '@/components/ui';
import type { TranslationKey } from '@/lib/i18n';
import type { ThemeColor } from '@/theme/use-theme-color';

import type { StatusPhase } from './hooks/use-payment-status';
import type { PaymentRecord } from './payment-types';

export function resolveReturnToPath(
  raw: string | undefined,
): '/pay-with' | '/review-booking' | null {
  if (raw === 'pay-with') return '/pay-with';
  if (raw === 'review-booking') return '/review-booking';
  return null;
}

export function isOrderPurpose(purpose: string | null | undefined): boolean {
  return purpose === 'ORDER' || Boolean(purpose?.startsWith('ORDER_'));
}

export function resolveTargetFor(
  payment: PaymentRecord | null,
  resolvedOrderId: string | null,
  paramFor: string | undefined,
): 'order' | 'topup' | null {
  if (resolvedOrderId || isOrderPurpose(payment?.purpose)) return 'order';
  if (payment?.purpose === 'WALLET_TOPUP') return 'topup';
  if (paramFor === 'order' || paramFor === 'topup') return paramFor;
  return null;
}

export const PAYMENT_STATUS_RESULT: Record<
  Exclude<StatusPhase, 'waiting'>,
  {
    icon: IconName;
    tone: ThemeColor;
    tint: string;
    titleKey: TranslationKey;
    bodyKey: TranslationKey;
  }
> = {
  paid: {
    icon: 'circle-check',
    tone: 'success',
    tint: 'bg-success/15',
    titleKey: 'payment.status.paidTitle',
    bodyKey: 'payment.status.paidBody',
  },
  switched_to_cash: {
    icon: 'circle-check',
    tone: 'success',
    tint: 'bg-success/15',
    titleKey: 'payment.status.paidCashTitle',
    bodyKey: 'payment.status.paidCashBody',
  },
  failed: {
    icon: 'circle-x',
    tone: 'danger',
    tint: 'bg-danger-soft',
    titleKey: 'payment.status.failedTitle',
    bodyKey: 'payment.status.failedBody',
  },
  timeout: {
    icon: 'clock',
    tone: 'foreground',
    tint: 'bg-surface-muted',
    titleKey: 'payment.status.timeoutTitle',
    bodyKey: 'payment.status.timeoutBody',
  },
  error: {
    icon: 'circle-alert',
    tone: 'danger',
    tint: 'bg-danger-soft',
    titleKey: 'payment.status.errorTitle',
    bodyKey: 'common.checkConnectionRetry',
  },
};

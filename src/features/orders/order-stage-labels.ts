import { getSelectedLanguage, translate } from '@/lib/i18n';
import type { Order, OrderStatus } from '@/types/api-models';
import { formatFare } from '@/utils/format';

export const ORDER_STAGE_LABEL: Record<OrderStatus, string> = {
  searching: 'Finding driver',
  heading_to_pickup: 'Driver on the way',
  arrived_at_pickup: 'Driver at pickup',
  pickup_complete: 'Out for delivery',
  arrived_at_drop: 'Driver at drop',
  awaiting_payment: 'Awaiting payment',
  payment_failed: 'Payment failed',
  delivery_failed: 'Delivery failed',
  unknown: 'Checking order status',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const ORDER_STAGE_HEADLINE: Record<OrderStatus, string> = {
  searching: 'Finding a nearby driver',
  heading_to_pickup: 'Driver on the way',
  arrived_at_pickup: 'Driver has arrived at pickup',
  pickup_complete: 'Package picked up',
  arrived_at_drop: 'Driver has arrived at the drop location',
  awaiting_payment: 'Awaiting payment',
  payment_failed: 'Payment failed',
  delivery_failed: 'Delivery failed',
  unknown: 'Checking order status',
  delivered: 'Delivered',
  cancelled: 'Order cancelled',
};

const FINISHED_STATUSES = new Set<OrderStatus>([
  'delivered',
  'cancelled',
  'payment_failed',
  'delivery_failed',
]);

const TERMINAL_STATUSES = new Set<OrderStatus>(['delivered', 'cancelled', 'delivery_failed']);

const ON_THE_ROAD_STATUSES = new Set<OrderStatus>([
  'heading_to_pickup',
  'arrived_at_pickup',
  'pickup_complete',
  'arrived_at_drop',
  'awaiting_payment',
]);

const CANCELLABLE_STATUSES = new Set<OrderStatus>([
  'searching',
  'heading_to_pickup',
  'arrived_at_pickup',
  'payment_failed',
]);

export function isFinishedOrder(status: OrderStatus): boolean {
  return FINISHED_STATUSES.has(status);
}

/** True when the backend considers the order permanently closed (no further documents/payment/tracking). */
export function isTerminalOrder(status: OrderStatus): boolean {
  return TERMINAL_STATUSES.has(status);
}

export function isOnTheRoadOrder(status: OrderStatus): boolean {
  return ON_THE_ROAD_STATUSES.has(status);
}

export function isCancellableOrder(status: OrderStatus): boolean {
  return CANCELLABLE_STATUSES.has(status);
}

export function liveEtaCopy(
  status: OrderStatus,
  eta: { minutes: number | null },
  isMultiStop: boolean,
): { headline: string; detail: string } {
  if (status === 'heading_to_pickup') {
    return {
      headline: eta.minutes ? `Pickup in ${eta.minutes} min` : ORDER_STAGE_HEADLINE[status],
      detail: 'Your driver is on the way to the pickup',
    };
  }
  const target = isMultiStop ? 'next stop' : 'drop';
  return {
    headline: eta.minutes
      ? `Reaching ${target} in ${eta.minutes} min`
      : ORDER_STAGE_HEADLINE[status],
    detail: isMultiStop ? 'On the way to the next stop' : 'Your goods are on the way',
  };
}

export const TRACKING_STEPS: { id: OrderStatus; label: string }[] = [
  { id: 'searching', label: 'Finding your driver' },
  { id: 'heading_to_pickup', label: 'Heading to pickup' },
  { id: 'pickup_complete', label: 'Pickup complete' },
  { id: 'delivered', label: 'Delivered' },
];

/** How the customer chose to pay at booking, for receipts and trip details. */
export function chosenMethodLabel(method: 'CASH' | 'UPI' | 'WALLET' | 'ONLINE'): string {
  if (method === 'WALLET') return 'RYNO Wallet';
  return method === 'UPI' ? 'UPI' : method === 'ONLINE' ? 'Paid online' : 'Cash';
}

const PRETTY_PAYMENT_METHOD: Record<string, string> = {
  CASH: 'Cash',
  UPI: 'UPI',
  UPI_INTENT: 'UPI',
  UPI_COLLECT: 'UPI',
  UPI_QR: 'UPI',
  WALLET: 'RYNO Wallet',
  NETBANKING: 'Netbanking',
  CARD: 'Card',
  CREDIT_CARD: 'Card',
  DEBIT_CARD: 'Card',
  ONLINE: 'Online',
};

function isActiveWalletSplit(order: Order): boolean {
  return Boolean(
    order.paymentSplit &&
    order.paymentSplit.holdStatus !== 'RELEASED' &&
    order.paymentSplit.walletPart > 0,
  );
}

/** Pretty-formats raw backend payment method codes and PR #34 wallet splits ("RYNO Wallet", "Wallet + Cash", "Wallet + UPI"). */
export function formatPaymentMethodLabel(order: Order): string {
  const raw = order.payment.methodLabel.trim();
  const key = raw.toUpperCase().replace(/\s+/g, '_');

  if (isActiveWalletSplit(order) && order.paymentSplit) {
    if (order.paymentSplit.paymentSplitMode === 'wallet' || order.paymentSplit.cashPart <= 0) {
      return 'RYNO Wallet';
    }
    if (key === 'UPI' || key === 'UPI_QR' || key === 'UPI_INTENT' || key === 'UPI_COLLECT') {
      return 'Wallet + UPI';
    }
    if (key === 'CARD' || key === 'CREDIT_CARD' || key === 'DEBIT_CARD') {
      return 'Wallet + Card';
    }
    if (key === 'NETBANKING') {
      return 'Wallet + Netbanking';
    }
    if (key === 'WALLET') {
      return 'RYNO Wallet';
    }
    return 'Wallet + Cash';
  }

  if (!raw || raw === '—' || key === 'NONE') return chosenMethodLabel(order.payment.chosenMethod);
  if (PRETTY_PAYMENT_METHOD[key]) return PRETTY_PAYMENT_METHOD[key];
  if (/^[A-Z0-9_]+$/.test(raw)) {
    const words = raw.toLowerCase().replace(/_/g, ' ');
    return words.charAt(0).toUpperCase() + words.slice(1);
  }
  return raw;
}

export function formatPaymentHoldStatus(holdStatus: string): string {
  const lang = getSelectedLanguage();
  const upper = holdStatus.toUpperCase();
  if (upper === 'CAPTURED') return translate(lang, 'order.split.holdCaptured');
  if (upper === 'RELEASED') return translate(lang, 'order.split.holdReleased');
  return translate(lang, 'order.split.holdHeld');
}

export function formatPaymentSplitLine(order: Order): string | null {
  const split = order.paymentSplit;
  if (!split) return null;
  const lang = getSelectedLanguage();
  if (split.holdStatus.toUpperCase() === 'RELEASED') {
    return translate(lang, 'order.split.releasedNote');
  }
  if (split.walletPart <= 0) return null;
  if (split.cashPart <= 0 || split.paymentSplitMode === 'wallet') {
    return translate(lang, 'order.split.walletOnlySummary', {
      wallet: formatFare(split.walletPart),
      status: formatPaymentHoldStatus(split.holdStatus),
    });
  }
  const remainderPaid = order.status === 'delivered' || order.payment.status === 'paid';
  return translate(
    lang,
    remainderPaid ? 'order.split.walletCashPaidSummary' : 'order.split.walletCashSummary',
    {
      wallet: formatFare(split.walletPart),
      cash: formatFare(split.cashPart),
      status: formatPaymentHoldStatus(split.holdStatus),
    },
  );
}

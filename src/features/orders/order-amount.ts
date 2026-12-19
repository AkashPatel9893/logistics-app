import type { Order } from '@/types/api-models';
import { formatFare } from '@/utils/format';

/**
 * Single source of truth for an order's payable total (including any driver tip exactly once).
 * `order-mapper` sets `pricing.payable` using `hasFinalAmount ? finalAmount : quotedAmount + tipTotal`
 * (backend `final_amount` already includes `tip_total`, whereas `quoted_amount` does not).
 */
export function getOrderPayableTotal(order: Order): number | null {
  if (order.pricing.payable != null) return order.pricing.payable;
  if (order.pricing.fare != null) {
    return order.status === 'cancelled' ? order.pricing.fare : order.pricing.fare + order.tipTotal;
  }
  return null;
}

/**
 * Amount still due to collect/pay online now. For WALLET bookings with an active/captured wallet
 * hold, this is ONLY the remaining cash/online part (`paymentSplit.cashPart`), not the full fare.
 */
export function getOrderDueNow(order: Order): number | null {
  if (order.paymentSplit && order.paymentSplit.holdStatus !== 'RELEASED') {
    return Math.max(0, order.paymentSplit.cashPart);
  }
  return getOrderPayableTotal(order);
}

/**
 * The amount shown beside an order's status: the cancellation charge for a cancelled trip, else
 * what was payable. A free cancellation shows no amount (just "Cancelled"), never "₹0".
 */
export function orderAmountLabel(order: Order): string | null {
  // Nothing is paid on a failed delivery (backend wallet/order_entries.py), so show no amount.
  if (order.status === 'delivery_failed') return null;
  const isCancelled = order.status === 'cancelled';
  const amount = isCancelled ? (order.cancellationFee ?? 0) : getOrderPayableTotal(order);
  if (amount == null || (isCancelled && amount === 0)) return null;
  return formatFare(amount);
}

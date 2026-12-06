import type { Order } from '@/types/api-models';
import { formatFare } from '@/utils/format';

/**
 * The amount shown beside an order's status: the cancellation charge for a cancelled trip, else
 * what was payable. A free cancellation shows no amount (just "Cancelled"), never "₹0".
 */
export function orderAmountLabel(order: Order): string | null {
  const isCancelled = order.status === 'cancelled';
  const amount = isCancelled ? (order.cancellationFee ?? 0) : order.pricing.payable;
  if (amount == null || (isCancelled && amount === 0)) return null;
  return formatFare(amount);
}

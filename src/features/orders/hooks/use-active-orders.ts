import { ORDER_STAGE_LABEL } from '@/features/orders/order-stage-labels';
import type { OrderStatus } from '@/lib/api/models';
import { isActiveOrder, useOrders } from '@/queries';

export interface ActiveOrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  /** Raw stage, for styling (the strip stands out once the driver has arrived). */
  stage: OrderStatus;
  destination: string;
  estimatedTime: string;
}

export function useActiveOrders(): ActiveOrderSummary[] {
  const { data: orders } = useOrders();

  return (orders ?? []).filter(isActiveOrder).map((order) => ({
    id: order.id,
    orderNumber: `Order #${order.number}`,
    stage: order.status,
    status: order.noDriverFound ? 'No driver found' : ORDER_STAGE_LABEL[order.status],
    destination: order.drop.label,
    estimatedTime: order.etaMinutes !== null ? `${order.etaMinutes} min` : '',
  }));
}

import { ORDER_STAGE_LABEL } from '@/features/orders/order-stage-labels';
import type { OrderStatus } from '@/types/api-models';
import { isActiveOrder, useOrders } from '@/features/orders/api/use-order-queries';
import { useRouter } from '@/services/navigation';

export interface ActiveOrderSummary {
  id: string;
  orderNumber: string;
  status: string;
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

export function useActiveOrderNavigation() {
  const router = useRouter();
  return {
    openOrder: (orderId: string) =>
      router.push({ pathname: '/order-tracking', params: { orderId } }),
    openOrders: () => router.push('/orders'),
  };
}

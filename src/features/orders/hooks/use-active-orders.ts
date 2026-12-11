import { useQueryClient, type InfiniteData } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { isActiveOrder, useOrders } from '@/features/orders/api/use-order-queries';
import { ORDER_STAGE_LABEL } from '@/features/orders/order-stage-labels';
import { useRouter } from '@/services/navigation';
import type { Order, OrderStatus } from '@/types/api-models';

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
  const queryClient = useQueryClient();
  const pagedData = queryClient.getQueryData<
    InfiniteData<{ items: Order[]; nextCursor: string | null }>
  >(queryKeys.orderPages);

  // Merge the up-to-100 recent orders list with any deeper pages already loaded in Orders history.
  const seen = new Set<string>();
  const combined: Order[] = [];
  for (const order of orders ?? []) {
    if (!seen.has(order.id)) {
      seen.add(order.id);
      combined.push(order);
    }
  }
  for (const page of pagedData?.pages ?? []) {
    for (const order of page.items) {
      if (!seen.has(order.id)) {
        seen.add(order.id);
        combined.push(order);
      }
    }
  }

  return combined.filter(isActiveOrder).map((order) => ({
    id: order.id,
    orderNumber: `Order #${order.number}`,
    stage: order.status,
    status: ORDER_STAGE_LABEL[order.status],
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

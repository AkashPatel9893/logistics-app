import type { Order } from '@/types/api-models';
import { isActiveOrder, useOrderHistory } from '@/features/orders/api/use-order-queries';

import { useNow } from '@/hooks/use-now';

import { orderDayLabel } from '../order-dates';

export type OrderListRow =
  | { kind: 'section'; id: string; title: string; isPast?: boolean }
  | { kind: 'day'; id: string; title: string }
  | { kind: 'empty-all'; id: string }
  | { kind: 'empty-past'; id: string }
  | { kind: 'empty-upcoming'; id: string }
  | { kind: 'skeleton'; id: string }
  | {
      kind: 'order';
      id: string;
      order: Order;
      isPast: boolean;
      /** First and last trip of its group, for the timeline line. */
      isFirst: boolean;
      isLast: boolean;
    };

const SKELETON_ROWS: OrderListRow[] = [
  { kind: 'skeleton', id: 'skeleton-0' },
  { kind: 'skeleton', id: 'skeleton-1' },
  { kind: 'skeleton', id: 'skeleton-2' },
];

function buildOrderRows(orders: Order[], hasLoadError: boolean, now: number): OrderListRow[] {
  const upcoming = orders.filter(isActiveOrder);
  const past = orders.filter((order) => !isActiveOrder(order));

  if (!hasLoadError && upcoming.length === 0 && past.length === 0) {
    return [{ kind: 'empty-all', id: 'empty-all' }];
  }

  const rows: OrderListRow[] = [{ kind: 'section', id: 'section-upcoming', title: 'In progress' }];
  if (upcoming.length === 0) rows.push({ kind: 'empty-upcoming', id: 'empty-upcoming' });
  upcoming.forEach((order, i) => {
    rows.push({
      kind: 'order',
      id: order.id,
      order,
      isPast: false,
      isFirst: i === 0,
      isLast: i === upcoming.length - 1,
    });
  });

  rows.push({ kind: 'section', id: 'section-past', title: 'Past', isPast: true });
  if (hasLoadError) return rows;
  if (past.length === 0) {
    rows.push({ kind: 'empty-past', id: 'empty-past' });
    return rows;
  }

  // Past trips grouped by day: a heading before each day's first trip.
  const days = past.map((order) => orderDayLabel(order.createdAt, now));
  past.forEach((order, i) => {
    const isFirst = days[i] !== days[i - 1];
    if (isFirst) rows.push({ kind: 'day', id: `day-${order.id}`, title: days[i] });
    rows.push({
      kind: 'order',
      id: order.id,
      order,
      isPast: true,
      isFirst,
      isLast: days[i] !== days[i + 1],
    });
  });
  return rows;
}

export function useOrderHistoryRows() {
  const ordersQuery = useOrderHistory();
  const orders = ordersQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const hasLoadError = ordersQuery.isError && !ordersQuery.data;
  const now = useNow(60_000);
  const rows = ordersQuery.isPending ? SKELETON_ROWS : buildOrderRows(orders, hasLoadError, now);

  return { rows, ordersQuery };
}

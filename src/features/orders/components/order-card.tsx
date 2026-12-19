import type { ReactNode } from 'react';

import { Skeleton } from '@/components/feedback';
import { VehicleImage } from '@/components/media/vehicle-image';
import { AppPressable, AppText, AppView, Card, Icon, StatusTag } from '@/components/ui';
import type { Order, OrderStatus } from '@/types/api-models';
import { formatFare, formatOrderTime } from '@/utils/format';

import { useOrderVehicle } from '../hooks/use-order-vehicle';
import { getOrderPayableTotal } from '../order-amount';
import { ORDER_STAGE_LABEL } from '../order-stage-labels';
import { OrderRoute } from './order-route';

export function statusTone(status: OrderStatus): 'success' | 'danger' | 'brand' {
  if (status === 'delivered') return 'success';
  if (status === 'cancelled' || status === 'payment_failed' || status === 'delivery_failed')
    return 'danger';
  return 'brand';
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <StatusTag label={ORDER_STAGE_LABEL[status]} tone={statusTone(status)} dot />;
}

export interface OrderCardProps {
  order: Order;
  onPress: (order: Order) => void;
  action?: ReactNode;
}

export function OrderCard({ order, onPress, action }: OrderCardProps) {
  const vehicle = useOrderVehicle(order);
  const hasPlaces = Boolean(order.pickup.label || order.drop.label);
  const amount =
    order.status === 'cancelled'
      ? (order.cancellationFee ?? 0)
      : order.status === 'delivery_failed'
        ? 0
        : getOrderPayableTotal(order);

  return (
    <Card variant="elevated" className="mb-3 overflow-hidden rounded-3xl p-0">
      <AppPressable
        onPress={() => onPress(order)}
        pressScale={0.985}
        accessibilityRole="button"
        accessibilityLabel={`${vehicle.name}, ${ORDER_STAGE_LABEL[order.status]}. Open details`}
        className="p-4"
      >
        <AppView row className="items-center">
          <AppView center className="mr-3 h-12 w-14">
            <VehicleImage
              imageUrl={vehicle.imageUrl}
              code={vehicle.code}
              style={{ width: 56, height: 42 }}
            />
          </AppView>
          <AppView className="flex-1 pr-2">
            <AppText numberOfLines={1} className="text-label-md font-bold text-foreground">
              {vehicle.name}
            </AppText>
            <AppText className="mt-0.5 text-label-xs text-muted">
              {order.createdAt ? formatOrderTime(Date.parse(order.createdAt)) : `#${order.number}`}
            </AppText>
          </AppView>
          <AppText className="mr-1 shrink-0 text-label-md font-bold tabular-nums text-foreground">
            {amount != null ? formatFare(amount) : '—'}
          </AppText>
          <Icon name="chevron.right" size={15} tone="icon-subtle" />
        </AppView>

        {hasPlaces ? (
          <AppView className="mt-3 rounded-2xl bg-surface-muted p-3 pb-2">
            <OrderRoute order={order} compact collapseStops />
          </AppView>
        ) : null}
      </AppPressable>

      <AppView
        row
        className="flex-wrap items-center justify-between gap-2 border-t border-divider px-4 py-3"
      >
        <AppView row className="flex-wrap items-center gap-1.5">
          <StatusBadge status={order.status} />
          {order.isPriority ? <StatusTag label="Priority" tone="brand" /> : null}
        </AppView>
        {action ? <AppView className="ml-auto">{action}</AppView> : null}
      </AppView>
    </Card>
  );
}

export function OrderCardSkeleton() {
  return (
    <Card variant="elevated" className="mb-3 overflow-hidden rounded-3xl p-0">
      <AppView className="p-4">
        <AppView row className="items-center">
          <Skeleton className="mr-3 size-12 rounded-2xl" />
          <AppView className="flex-1 gap-2">
            <Skeleton className="h-4 w-28 rounded-md" />
            <Skeleton className="h-3 w-40 rounded-md" />
          </AppView>
          <Skeleton className="h-4 w-14 rounded-md" />
        </AppView>
        <Skeleton className="mt-3 h-[72px] w-full rounded-2xl" />
      </AppView>
      <AppView row className="items-center justify-between border-t border-divider px-4 py-3">
        <Skeleton className="h-5 w-20 rounded-full" />
      </AppView>
    </Card>
  );
}

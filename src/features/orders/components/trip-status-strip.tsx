import { AnimatedView } from '@/components/layout';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { cn } from '@/utils/cn';
import { DURATION, FadeIn, FadeOut } from '@/theme/motion';
import { useActiveOrderNavigation, useActiveOrders } from '../hooks/use-active-orders';

const ARRIVED = new Set(['arrived_at_pickup', 'arrived_at_drop']);

export function TripStatusStrip({ className }: { className?: string }) {
  const { openOrder, openOrders } = useActiveOrderNavigation();
  const orders = useActiveOrders();
  const order = orders[0];
  if (!order) return null;

  const isMulti = orders.length > 1;
  const isArrived = ARRIVED.has(order.stage);
  const detail = isMulti
    ? `${orders.length} orders live`
    : order.estimatedTime
      ? order.estimatedTime
      : order.destination
        ? `To ${order.destination}`
        : '';

  const open = () => (isMulti ? openOrders() : openOrder(order.id));

  return (
    <AnimatedView
      entering={FadeIn.duration(DURATION.enter)}
      exiting={FadeOut.duration(DURATION.small)}
      className={cn('px-4 pb-2', className)}
    >
      <AppPressable
        onPress={open}
        pressScale={0.98}
        accessibilityRole="button"
        accessibilityLabel={[order.status, detail, isMulti ? 'Open orders' : 'Track order']
          .filter(Boolean)
          .join(', ')}
        className={cn(
          'min-h-10 flex-row items-center rounded-full py-1.5 pl-1.5 pr-3',
          isArrived ? 'bg-brand' : 'bg-brand-tint',
        )}
      >
        <AppView
          center
          className={cn('mr-2 size-7 shrink-0 rounded-full', isArrived ? 'bg-surface' : 'bg-brand')}
        >
          <Icon name="box.truck.fill" size={13} tone={isArrived ? 'brand' : 'brand-foreground'} />
        </AppView>
        <AppText
          numberOfLines={1}
          className={cn(
            'mr-2 flex-1 text-label-sm font-bold',
            isArrived ? 'text-brand-foreground' : 'text-foreground',
          )}
        >
          {order.status}
          {detail ? (
            <AppText
              className={cn(
                'text-label-sm font-medium',
                isArrived ? 'text-brand-foreground/85' : 'text-muted',
              )}
            >
              {` · ${detail}`}
            </AppText>
          ) : null}
        </AppText>
        <Icon name="chevron.right" size={13} tone={isArrived ? 'brand-foreground' : 'brand'} />
      </AppPressable>
    </AnimatedView>
  );
}

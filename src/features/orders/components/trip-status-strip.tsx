import { AnimatedView, AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { cn } from '@/lib/cn';
import { DURATION, FadeIn, FadeOut } from '@/lib/motion';
import { useRouter } from '@/lib/navigation';

import { useActiveOrders } from '../hooks/use-active-orders';

const ARRIVED = new Set(['arrived_at_pickup', 'arrived_at_drop']);

/**
 * A slim live-trip strip under the header of screens outside the tabs (booking, wallet, support,
 * offers, saved addresses), as in Uber's "indicating ride status": the stage and ETA at a glance,
 * tap to track. It turns solid orange once the driver has arrived. The tab screens have the
 * larger ActiveRidesDock instead, and the tracking and chat screens show the trip themselves.
 */
export function TripStatusStrip({ className }: { className?: string }) {
  const router = useRouter();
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

  const open = () =>
    isMulti
      ? router.push('/orders')
      : router.push({ pathname: '/order-tracking', params: { orderId: order.id } });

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
          'h-10 flex-row items-center rounded-full pl-1.5 pr-3',
          isArrived ? 'bg-brand' : 'bg-brand-tint',
        )}
      >
        <AppView
          center
          className={cn('mr-2 size-7 rounded-full', isArrived ? 'bg-surface' : 'bg-brand')}
        >
          <Icon name="box.truck.fill" size={13} tone={isArrived ? 'brand' : 'brand-foreground'} />
        </AppView>
        <AppText
          numberOfLines={1}
          className={cn(
            'flex-1 text-[13px] font-bold',
            isArrived ? 'text-brand-foreground' : 'text-foreground',
          )}
        >
          {order.status}
          {detail ? (
            <AppText
              className={cn(
                'text-[13px] font-medium',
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

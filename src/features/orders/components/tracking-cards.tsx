import { Avatar, VehicleImage } from '@/components/media';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import type { Order } from '@/types/api-models';
import { cn } from '@/utils/cn';

import { useOrderVehicle } from '../hooks/use-order-vehicle';
import { SearchingTripFacts } from './searching-trip-facts';

const CARD = 'mt-4 rounded-3xl border border-border/60 bg-surface p-4 shadow-card-subtle';

/** A "···" button: three dots in a soft square (the icon set has no ellipsis). */
export function MoreButton({
  onPress,
  accessibilityLabel,
  className,
}: {
  onPress: () => void;
  accessibilityLabel: string;
  className?: string;
}) {
  return (
    <AppPressable
      onPress={onPress}
      pressScale={0.92}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className={cn(
        'size-12 shrink-0 flex-row items-center justify-center gap-1 rounded-2xl bg-surface-muted active:bg-border',
        className,
      )}
    >
      {[0, 1, 2].map((dot) => (
        <AppView key={dot} className="size-1 rounded-full bg-foreground" />
      ))}
    </AppPressable>
  );
}

/** The pickup PIN in a bold brand card, so it can be read out to the driver at a glance. */
export function PinCard({ pin }: { pin: string }) {
  return (
    <AppView
      row
      accessibilityLabel={`Your pickup PIN ${pin.split('').join(' ')}. Share it with your driver.`}
      className="mt-4 items-center rounded-3xl bg-brand px-5 py-4"
    >
      <Icon name="lock.fill" size={18} tone="brand-foreground" />
      <AppView className="ml-3 flex-1 pr-3">
        <AppText className="text-label-md font-semibold text-brand-foreground">Your PIN</AppText>
        <AppText className="text-label-xs text-brand-foreground/80">
          Share it with your driver at pickup
        </AppText>
      </AppView>
      <AppText className="shrink-0 pl-0.5 text-heading-xl font-bold tabular-nums tracking-[2px] text-brand-foreground">
        {pin}
      </AppText>
    </AppView>
  );
}

/** "Pickup 8ft details / Meet at the pickup point" with a "···" button that opens Trip details. */
export function TripSummaryCard({
  order,
  onOpenDetails,
}: {
  order: Order;
  onOpenDetails: () => void;
}) {
  const vehicle = useOrderVehicle(order);
  const beforePickup = ['searching', 'heading_to_pickup', 'arrived_at_pickup'].includes(
    order.status,
  );
  const place = beforePickup ? order.pickup.label : order.drop.label;
  const line = beforePickup
    ? order.status === 'arrived_at_pickup'
      ? 'Driver is at the pickup'
      : 'Meet at the pickup point'
    : order.status === 'awaiting_payment' || order.status === 'payment_failed'
      ? 'Parcel delivered'
      : order.status === 'arrived_at_drop'
        ? order.stops.length > 1
          ? 'Driver is at a drop stop'
          : 'Driver is at the drop'
        : order.stops.length > 1
          ? 'On the way to your stops'
          : 'On the way to the drop';

  return (
    <AppView className={CARD}>
      <AppView row className="items-center">
        <AppView className="flex-1 pr-3">
          <AppText numberOfLines={1} className="text-label-sm text-muted">
            {vehicle.name} details
          </AppText>
          {/* Two lines so "Meet at the pickup point" is never cut off at large text sizes. */}
          <AppText numberOfLines={2} className="mt-0.5 text-heading-xs font-bold text-foreground">
            {line}
          </AppText>
          {place ? (
            <AppText numberOfLines={1} className="mt-0.5 text-label-sm text-muted">
              {place}
            </AppText>
          ) : null}
        </AppView>
        <MoreButton onPress={onOpenDetails} accessibilityLabel="Trip details" />
      </AppView>
      {order.status === 'searching' && !order.driver ? <SearchingTripFacts order={order} /> : null}
    </AppView>
  );
}

/**
 * The driver: their initials over the vehicle picture with the rating under it, the plate large
 * on the right with the vehicle below, then Message, Call and "···" (Trip details).
 */
export function DriverCard({
  order,
  onChat,
  chatUnread = 0,
  onCall,
  onMore,
}: {
  order: Order;
  onChat?: () => void;
  /** Driver messages not read yet: shown as a count on Message. */
  chatUnread?: number;
  onCall?: () => void;
  onMore: () => void;
}) {
  const vehicle = useOrderVehicle(order);
  const driver = order.driver;

  if (!driver) {
    return (
      <AppView row className={cn(CARD, 'items-center')}>
        <AppView center className="mr-3 size-12 rounded-full bg-surface-muted">
          <Icon name="person.fill" size={20} tone="icon-subtle" />
        </AppView>
        <AppView className="flex-1">
          <AppText className="text-label-md font-semibold text-foreground">
            {order.status === 'searching' ? 'Finding your driver' : 'Driver details unavailable'}
          </AppText>
          <AppText className="mt-0.5 text-label-sm text-muted">
            Their name and vehicle show here once they accept.
          </AppText>
        </AppView>
      </AppView>
    );
  }

  return (
    <AppView className={CARD}>
      <AppView row className="items-start">
        <AppView>
          <AppView row className="items-center">
            <AppView className="z-10 rounded-full border-[3px] border-surface">
              <Avatar
                name={driver.name || 'Driver'}
                source={driver.photoUrl ?? undefined}
                size="lg"
              />
            </AppView>
            <AppView className="-ml-4">
              <VehicleImage
                imageUrl={vehicle.imageUrl}
                code={vehicle.code}
                style={{ width: 96, height: 64 }}
              />
            </AppView>
          </AppView>
          {driver.rating !== null ? (
            <AppView row className="ml-3 mt-1 items-center gap-1">
              <Icon name="star.fill" size={12} tone="foreground" />
              <AppText className="text-label-sm font-medium text-foreground">
                {driver.rating.toFixed(1)}
                {driver.ratingCount ? (
                  <AppText className="text-label-sm font-normal text-muted">
                    {` (${driver.ratingCount})`}
                  </AppText>
                ) : null}
              </AppText>
            </AppView>
          ) : null}
        </AppView>
        <AppView className="flex-1 items-end pl-2 pt-2">
          {driver.vehiclePlate ? (
            <AppText
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              accessibilityLabel={`Vehicle registration ${driver.vehiclePlate}`}
              className="text-heading-sm font-bold tracking-tight text-foreground"
            >
              {driver.vehiclePlate}
            </AppText>
          ) : null}
          <AppText numberOfLines={2} className="mt-0.5 text-right text-label-sm text-muted">
            {driver.vehicleLabel || vehicle.name}
          </AppText>
        </AppView>
      </AppView>

      <AppText numberOfLines={1} className="mt-2 text-label-lg font-semibold text-foreground">
        {driver.name || 'Driver assigned'}
      </AppText>

      <AppView row className="mt-3 gap-2.5">
        {onChat ? (
          <AppPressable
            onPress={onChat}
            pressScale={0.96}
            accessibilityRole="button"
            accessibilityLabel={
              chatUnread > 0
                ? `Message driver, ${chatUnread} unread ${chatUnread === 1 ? 'message' : 'messages'}`
                : 'Message driver'
            }
            className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl border border-brand-border/70 bg-brand-soft active:opacity-80"
          >
            <Icon name="message.fill" size={17} tone="brand" />
            <AppText className="text-label-md font-semibold text-brand-strong">Message</AppText>
            {chatUnread > 0 ? (
              <AppView center className="h-5 min-w-5 rounded-full bg-brand px-1.5">
                <AppText
                  maxFontSizeMultiplier={1.1}
                  className="text-label-xs font-bold tabular-nums text-brand-foreground"
                >
                  {chatUnread > 9 ? '9+' : chatUnread}
                </AppText>
              </AppView>
            ) : null}
          </AppPressable>
        ) : (
          <AppView className="flex-1" />
        )}
        {onCall ? (
          <AppPressable
            onPress={onCall}
            pressScale={0.92}
            accessibilityRole="button"
            accessibilityLabel="Call driver"
            className="size-12 shrink-0 items-center justify-center rounded-2xl bg-brand active:opacity-85"
          >
            <Icon name="phone.fill" size={18} tone="brand-foreground" />
          </AppPressable>
        ) : null}
        <MoreButton onPress={onMore} accessibilityLabel="Trip details" />
      </AppView>
    </AppView>
  );
}

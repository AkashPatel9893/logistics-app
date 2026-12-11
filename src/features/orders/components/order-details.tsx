import { useRef, type ReactNode } from 'react';

import {
  AnimatedView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
  LargeTitleScrollView,
  useLargeTitle,
} from '@/components/layout';
import { VehicleImage } from '@/components/media/vehicle-image';
import { AppSpinner } from '@/components/feedback';
import { AppPressable, AppText, AppView, Icon, type IconName, CloseButton } from '@/components/ui';
import type { Order } from '@/types/api-models';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';
import { enterFromBelow } from '@/theme/motion';

import { useOrderVehicle } from '../hooks/use-order-vehicle';
import { orderDateTime } from '../order-dates';
import { ORDER_STAGE_LABEL, chosenMethodLabel } from '../order-stage-labels';
import { DeliveryRating } from './delivery-rating';
import { GoodsClaimCard } from './goods-claim-card';
import { statusTone } from './order-card';
import { OrderFareCard } from './order-fare-card';
import { OrderReceiptCard } from './order-receipt-card';
import { OrderRoute } from './order-route';
import { OrderStatusTimeline } from './order-status-timeline';
import { TripRoutePreview } from './trip-route-preview';

export interface OrderDetailsProps {
  order: Order;
  rating: number | null;
  isRating: boolean;
  onRate: (rating: number) => void;
  onBack: () => void;
  onHelp: () => void;
  /** Shown as a "Rebook" pill when given. */
  onRebook?: () => void;
  /** Pause the route sweep, e.g. while another screen covers this one. */
  routePaused?: boolean;
  isRebooking?: boolean;
}

/**
 * A finished trip, laid out like Uber's Trip details: close button and centred title, a still
 * map of the route, "{vehicle} trip" with the date, fare and status, action pills, the stops,
 * info rows (driver, payment, rating), the fare breakdown, the trip timeline, then Help & safety.
 */
export function OrderDetails({
  order,
  rating,
  isRating,
  onRate,
  onBack,
  onHelp,
  onRebook,
  isRebooking = false,
  routePaused = false,
}: OrderDetailsProps) {
  const isDelivered = order.status === 'delivered';
  const { scrollY, titleY, scrollRef, onScroll } = useLargeTitle(-1);
  const vehicle = useOrderVehicle(order);
  const title = `${vehicle.name} trip`;
  // Where the title row sits in the page, and the title within it (centred beside the picture).
  const titleRow = useRef({ y: -1, inner: -1 });
  const placeTitle = () => {
    const { y, inner } = titleRow.current;
    if (y >= 0 && inner >= 0) titleY.set(y + inner);
  };
  const tone = statusTone(order.status);
  const amount =
    order.status === 'cancelled' ? (order.cancellationFee ?? 0) : order.pricing.payable;
  const when = orderDateTime(order.createdAt) ?? `Order #${order.number}`;
  const rawMethod = order.payment.methodLabel.trim();
  const paymentLabel =
    rawMethod && rawMethod !== '—' ? rawMethod : chosenMethodLabel(order.payment.chosenMethod);
  const driver = order.driver
    ? [order.driver.name, order.driver.vehiclePlate].filter(Boolean).join(' · ')
    : 'No driver assigned';

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      {/* One title, "{vehicle} trip": it scrolls with the page below the map, then moves into the
          bar and shrinks there (no separate "Trip details" label). */}
      <LargeTitleBar
        title={title}
        scrollY={scrollY}
        titleY={titleY}
        titleInsetLeft={16}
        titleInsetRight={16 + 84 + 12}
        leading={<CloseButton onPress={onBack} />}
      />

      <LargeTitleScrollView
        scrollRef={scrollRef}
        onScroll={onScroll}
        contentContainerClassName="px-4 pb-safe-offset-8"
      >
        <AnimatedView entering={enterFromBelow(0)}>
          <TripRoutePreview order={order} routePaused={routePaused} />
        </AnimatedView>

        <AppView
          row
          // The visible title is drawn by the bar; this row tells it where the title rests.
          onLayout={(event) => {
            titleRow.current.y = event.nativeEvent.layout.y;
            placeTitle();
          }}
          className="mt-6 items-center"
        >
          <AppView
            onLayout={(event) => {
              titleRow.current.inner = event.nativeEvent.layout.y;
              placeTitle();
            }}
            className="flex-1 pr-3"
          >
            <LargeTitle title={title} className="mt-0" />
          </AppView>
          <VehicleImage
            imageUrl={vehicle.imageUrl}
            code={vehicle.code}
            style={{ width: 84, height: 62 }}
          />
        </AppView>

        <AppText className="mt-3 text-label-md text-foreground">{when}</AppText>
        <AppText className="mt-1 text-label-md tabular-nums text-foreground">
          {amount != null ? formatFare(amount) : '—'}
        </AppText>
        <AppView
          className={cn(
            'mt-2 self-start rounded-md px-2 py-0.5',
            tone === 'success' ? 'bg-success' : tone === 'danger' ? 'bg-danger' : 'bg-brand',
          )}
        >
          <AppText className="text-label-sm font-semibold text-white">
            {ORDER_STAGE_LABEL[order.status]}
          </AppText>
        </AppView>

        <AppView row className="mt-5 gap-3">
          {onRebook ? (
            <Pill icon="arrow.clockwise" label="Rebook" onPress={onRebook} busy={isRebooking} />
          ) : null}
          <Pill icon="questionmark.circle" label="Get help" onPress={onHelp} />
        </AppView>

        <AppView className="mt-6">
          <OrderRoute order={order} />
        </AppView>

        <AppView className="mt-4">
          <InfoRow
            icon="person"
            title={driver}
            subtitle={order.driver ? 'Your driver' : undefined}
          />
          <InfoRow
            icon="creditcard"
            title={paymentLabel}
            subtitle={
              order.pricing.distanceKm != null ? `${order.pricing.distanceKm} km trip` : undefined
            }
          />
          {order.goodsLabel ? (
            <InfoRow icon="shippingbox.fill" title={order.goodsLabel} subtitle="What you sent" />
          ) : null}
          {isDelivered ? (
            <AppView className="border-t border-divider pt-3">
              <AppText className="ml-12 text-label-md font-semibold text-foreground">
                Rate your trip
              </AppText>
              <DeliveryRating
                driverName={order.driver?.name || 'your driver'}
                rating={rating}
                isSubmitting={isRating}
                onRate={onRate}
              />
            </AppView>
          ) : null}
        </AppView>

        <AnimatedView entering={enterFromBelow(1)} className="mt-6">
          {isDelivered ? <OrderReceiptCard order={order} /> : <OrderFareCard order={order} />}
        </AnimatedView>

        <OrderStatusTimeline orderId={order.id} />

        <AppText
          accessibilityRole="header"
          className="mb-1 mt-8 text-heading-sm font-bold tracking-tight text-foreground"
        >
          Help & safety
        </AppText>
        <InfoRow
          icon="message.fill"
          title="Get help with this trip"
          subtitle="Report an issue or talk to us"
          onPress={onHelp}
          first
        />
        <AppView className="mt-3">
          <GoodsClaimCard order={order} />
        </AppView>
      </LargeTitleScrollView>
    </AppView>
  );
}

function Pill({
  icon,
  label,
  onPress,
  busy = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  busy?: boolean;
}) {
  return (
    <AppPressable
      onPress={onPress}
      disabled={busy}
      pressScale={0.96}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy }}
      className="h-12 flex-row items-center gap-2.5 rounded-full bg-surface-muted px-5 active:bg-border"
    >
      {busy ? <AppSpinner /> : <Icon name={icon} size={18} tone="foreground" />}
      <AppText className="text-label-md font-semibold text-foreground">{label}</AppText>
    </AppPressable>
  );
}

/** An icon and a line or two, with a divider above; a chevron when it does something. */
function InfoRow({
  icon,
  title,
  subtitle,
  onPress,
  first = false,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  first?: boolean;
}) {
  const content: ReactNode = (
    <>
      <AppView className="w-12 items-start pl-1">
        <Icon name={icon} size={22} tone="foreground" />
      </AppView>
      <AppView className="flex-1 pr-2">
        <AppText numberOfLines={2} className="text-label-md text-foreground">
          {title}
        </AppText>
        {subtitle ? (
          <AppText numberOfLines={2} className="mt-0.5 text-label-sm text-muted">
            {subtitle}
          </AppText>
        ) : null}
      </AppView>
      {onPress ? <Icon name="chevron.right" size={16} tone="icon-subtle" /> : null}
    </>
  );
  const className = cn('min-h-16 flex-row items-center py-3', !first && 'border-t border-divider');
  if (!onPress) return <AppView className={className}>{content}</AppView>;
  return (
    <AppPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      className={className}
    >
      {content}
    </AppPressable>
  );
}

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
import {
  ActionPill,
  AppPressable,
  AppText,
  AppView,
  Button,
  CloseButton,
  Icon,
  StatusTag,
  type IconName,
} from '@/components/ui';
import { enterFromBelow } from '@/theme/motion';
import { useTranslation } from '@/lib/i18n';
import type { Order } from '@/types/api-models';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';

import { useOrderVehicle } from '../hooks/use-order-vehicle';
import { getOrderDueNow, getOrderPayableTotal } from '../order-amount';
import { orderDateTime } from '../order-dates';
import {
  formatPaymentMethodLabel,
  formatPaymentSplitLine,
  ORDER_STAGE_LABEL,
} from '../order-stage-labels';
import { DeliveryRating } from './delivery-rating';
import { GoodsClaimCard } from './goods-claim-card';
import { statusTone } from './order-card';
import { OrderDocumentsCard } from './order-documents-card';
import { OrderFareCard } from './order-fare-card';
import { OrderReceiptCard } from './order-receipt-card';
import { OrderRoute } from './order-route';
import { TripRoutePreview } from './trip-route-preview';

export interface OrderDetailsProps {
  order: Order;
  rating: number | null;
  alreadyRated?: boolean;
  isRating: boolean;
  onRate: (rating: number) => void;
  onBack: () => void;
  onHelp: () => void;
  /** Shown as a "Rebook" pill when given. */
  onRebook?: () => void;
  /** Shown on payment_failed orders so the customer can retry online payment. */
  onRetryPayment?: () => void;
  /** Shown on payment_failed orders when still cancellable. */
  onCancelTrip?: () => void;
  isCancelling?: boolean;
  /** Pause the route sweep, e.g. while another screen covers this one. */
  routePaused?: boolean;
  isRebooking?: boolean;
}

function PaymentFailedBanner({
  amount,
  onRetryPayment,
  onCancelTrip,
  isCancelling,
}: {
  amount: number | null;
  onRetryPayment?: () => void;
  onCancelTrip?: () => void;
  isCancelling: boolean;
}) {
  const { t } = useTranslation();
  return (
    <AppView className="mt-5 rounded-3xl border border-danger/30 bg-danger/10 p-4">
      <AppView row className="items-center gap-2">
        <Icon name="exclamationmark.bubble.fill" size={18} tone="danger" />
        <AppText className="flex-1 text-label-md font-bold text-foreground">
          {t('order.paymentFailedTitle')}
        </AppText>
      </AppView>
      <AppText className="mt-1 text-paragraph-sm text-foreground-secondary">
        {t('order.paymentFailedBody')}
      </AppText>
      <AppView className="mt-3 gap-2">
        {onRetryPayment ? (
          <Button
            label={
              amount != null
                ? t('order.payRetryAmount', { amount: formatFare(amount) })
                : t('payment.status.retryPayment')
            }
            variant="primary"
            size="md"
            onPress={onRetryPayment}
          />
        ) : null}
        {onCancelTrip ? (
          <Button
            label={t('order.cancelTrip')}
            variant="destructive-soft"
            size="md"
            loading={isCancelling}
            onPress={onCancelTrip}
          />
        ) : null}
      </AppView>
    </AppView>
  );
}

/**
 * A finished (or payment-failed) trip, laid out like Uber's Trip details: close button and
 * centred title, route map, "{vehicle} trip" with date, fare, status, recovery/action controls,
 * stops, info rows, fare/receipt card, commercial documents, timeline, and Help & safety.
 */
export function OrderDetails({
  order,
  rating,
  alreadyRated = false,
  isRating,
  onRate,
  onBack,
  onHelp,
  onRebook,
  onRetryPayment,
  onCancelTrip,
  isCancelling = false,
  isRebooking = false,
  routePaused = false,
}: OrderDetailsProps) {
  const { t } = useTranslation();
  const isDelivered = order.status === 'delivered';
  const isPaymentFailed = order.status === 'payment_failed';
  const { scrollY, titleY, scrollRef, onScroll } = useLargeTitle(-1);
  const vehicle = useOrderVehicle(order);
  const title = t('order.vehicleTrip', { vehicle: vehicle.name });
  const titleRow = useRef({ y: -1, inner: -1 });
  const placeTitle = () => {
    const { y, inner } = titleRow.current;
    if (y >= 0 && inner >= 0) titleY.set(y + inner);
  };
  const tone = statusTone(order.status);
  const payable = getOrderPayableTotal(order);
  const dueNow = getOrderDueNow(order);
  const splitLine = formatPaymentSplitLine(order);
  const amount =
    order.status === 'cancelled'
      ? (order.cancellationFee ?? 0)
      : order.status === 'delivery_failed'
        ? 0
        : payable;
  const when = orderDateTime(order.createdAt) ?? t('order.numberLabel', { number: order.number });
  const paymentLabel = formatPaymentMethodLabel(order);
  const driver = order.driver
    ? [order.driver.name, order.driver.vehiclePlate].filter(Boolean).join(' · ')
    : t('order.noDriverAssigned');

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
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
        <AppView row className="mt-2 flex-wrap items-center gap-2">
          <StatusTag label={ORDER_STAGE_LABEL[order.status]} tone={tone} />
          {order.isPriority ? <StatusTag label={t('order.priority')} tone="brand" /> : null}
        </AppView>

        {isPaymentFailed && (onRetryPayment || onCancelTrip) ? (
          <PaymentFailedBanner
            amount={dueNow}
            onRetryPayment={onRetryPayment}
            onCancelTrip={onCancelTrip}
            isCancelling={isCancelling}
          />
        ) : null}

        <AppView row className="mt-5 flex-wrap gap-3">
          {onRebook ? (
            <ActionPill
              icon="arrow.clockwise"
              label={t('order.rebook')}
              variant="muted"
              size="md"
              loading={isRebooking}
              onPress={onRebook}
            />
          ) : null}
          <ActionPill
            icon="questionmark.circle"
            label={t('order.getHelp')}
            variant="muted"
            size="md"
            onPress={onHelp}
          />
        </AppView>

        <AppView className="mt-6">
          <OrderRoute order={order} />
        </AppView>

        <AppView className="mt-4">
          <InfoRow
            icon="person"
            title={driver}
            subtitle={order.driver ? t('order.yourDriver') : undefined}
          />
          <InfoRow
            icon="creditcard"
            title={paymentLabel}
            subtitle={splitLine ?? t('order.paymentMethod')}
          />
          {order.billingGstin ? (
            <InfoRow icon="receipt" title={order.billingGstin} subtitle={t('order.buyerGstin')} />
          ) : null}
          {order.goodsLabel ? (
            <InfoRow
              icon="shippingbox.fill"
              title={order.goodsLabel}
              subtitle={t('order.whatYouSent')}
            />
          ) : null}
          {isDelivered ? (
            <DeliveryRating
              driverName={order.driver?.name || t('order.yourDriverLower')}
              rating={rating}
              comment={order.ratingComment}
              alreadyRated={alreadyRated}
              isSubmitting={isRating}
              onRate={onRate}
            />
          ) : null}
        </AppView>

        <AnimatedView entering={enterFromBelow(1)} className="mt-6">
          {isDelivered ? <OrderReceiptCard order={order} /> : <OrderFareCard order={order} />}
        </AnimatedView>

        <OrderDocumentsCard order={order} />

        <AppText
          accessibilityRole="header"
          className="mb-1 mt-8 text-heading-sm font-bold tracking-tight text-foreground"
        >
          {t('order.helpSafety')}
        </AppText>
        <InfoRow
          icon="message.fill"
          title={t('order.helpWithTrip')}
          subtitle={t('order.helpWithTripSubtitle')}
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
      <AppView className="mr-3 w-9 items-center">
        <Icon name={icon} size={20} tone="foreground" />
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

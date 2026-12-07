import { AnimatedView } from '@/components/layout';
import { AppPressable, AppText, AppView, Button, Icon } from '@/components/ui';
import { useNow } from '@/hooks/use-now';
import { type Order } from '@/types/api-models';
import { DURATION, FadeIn } from '@/theme/motion';

import { useRebook } from '../hooks/use-rebook';
import { type LiveEta } from '../tracking-geometry';
import { liveEtaCopy, ORDER_STAGE_HEADLINE } from '../order-stage-labels';
import { PayOnlineCard } from './pay-online-card';
import { ShareTrackingCard } from './share-tracking-card';
import { StopProgressList } from './stop-progress-list';
import { TipCard } from './tip-card';
import { DriverCard, PinCard, TripSummaryCard } from './tracking-cards';
import { TrackingProgressBar } from './tracking-timeline';
import { WaitingBar } from './waiting-bar';

const CHAT_STATUSES = new Set<Order['status']>([
  'heading_to_pickup',
  'arrived_at_pickup',
  'pickup_complete',
  'arrived_at_drop',
  'awaiting_payment',
]);

/** The pickup PIN, shown only while the driver is heading to or waiting at the pickup. */
export function activePickupPin(order: Order): string | null {
  return order.pickupOtp &&
    (order.status === 'heading_to_pickup' || order.status === 'arrived_at_pickup')
    ? order.pickupOtp
    : null;
}

interface TrackingSheetContentProps {
  order: Order;
  liveEta: LiveEta | null;
  locationStale: boolean;
  isRefetchError: boolean;
  isSharing: boolean;
  isOnTheRoad: boolean;
  onRetryRefresh: () => void;
  onContactDriver: () => void;
  onChat: () => void;
  onOpenDetails: () => void;
  onShare: (stopId?: string, code?: string) => void;
  /** Set while the order can be cancelled with no driver yet: shows "Cancel trip" in the sheet. */
  onCancel?: () => void;
  isCancelling?: boolean;
  /** Set when online payment is on: opens Checkout for this order. */
  onPayOnline?: () => void;
}

/**
 * The live trip sheet: a centred headline ("Pickup in 3 min"), the PIN in a brand card, the
 * extra-for-a-faster-pickup card while searching, the trip card and the driver card (both with
 * "···" for Trip details, which holds the payment, share, help and cancel), then the receiver's
 * code or the stops. While no driver is assigned (searching, or no driver found) "Cancel trip"
 * also sits right under the headline, so it is never hidden behind "···".
 */
export function TrackingSheetContent({
  order,
  liveEta,
  locationStale,
  isRefetchError,
  isSharing,
  isOnTheRoad,
  onRetryRefresh,
  onContactDriver,
  onChat,
  onOpenDetails,
  onShare,
  onCancel,
  isCancelling = false,
  onPayOnline,
}: TrackingSheetContentProps) {
  const { status } = order;
  const isSearching = status === 'searching';
  const { rebook, rebookingId } = useRebook();
  const canSearchAgain = order.noDriverFound && order.stops.length <= 1;
  const canChat = Boolean(order.driver) && CHAT_STATUSES.has(status);
  const etaCopy = liveEta ? liveEtaCopy(status, liveEta, order.stops.length > 1) : null;
  const pin = activePickupPin(order);
  const driverName = order.driver?.name;

  const prepaymentDue = order.payment.prepaymentDue;
  const headline = prepaymentDue
    ? 'Waiting for payment'
    : order.noDriverFound
      ? 'No driver found'
      : isSearching
        ? 'Trip requested'
        : (etaCopy?.headline ?? ORDER_STAGE_HEADLINE[status]);
  const detail = prepaymentDue
    ? `Booking #${order.number}`
    : order.noDriverFound
      ? 'All nearby drivers are busy. You have not been charged.'
      : isSearching
        ? 'Finding drivers nearby'
        : status === 'heading_to_pickup' && driverName
          ? `${driverName} is on the way to meet you`
          : (etaCopy?.detail ?? `Booking #${order.number}`);

  return (
    <>
      {isRefetchError ? (
        <AppPressable
          onPress={onRetryRefresh}
          accessibilityRole="button"
          accessibilityLabel="Could not refresh order. Tap to retry."
          className="mb-3 rounded-2xl bg-surface-muted px-4 py-3"
        >
          <AppText className="text-[14px] text-muted">
            Couldn&apos;t refresh your order. Tap to try again.
          </AppText>
        </AppPressable>
      ) : null}

      <AnimatedView
        key={status}
        entering={FadeIn.duration(DURATION.enter)}
        className="items-center"
      >
        <AppText
          accessibilityRole="header"
          className="text-center text-[24px] font-bold tracking-tight text-foreground"
        >
          {headline}
        </AppText>
        <AppText className="mt-1 text-center text-[16px] text-muted">{detail}</AppText>
      </AnimatedView>

      {canSearchAgain ? (
        <Button
          label="Search again"
          variant="brand"
          className="mt-4 h-12 rounded-2xl"
          loading={rebookingId === order.id}
          onPress={() => void rebook(order)}
        />
      ) : (
        <TrackingProgressBar stage={status} />
      )}

      {onCancel ? (
        <Button
          label="Cancel trip"
          variant="secondary"
          size="md"
          className="mt-3"
          textClassName="text-danger"
          loading={isCancelling}
          accessibilityHint="Asks why, then confirms before cancelling"
          onPress={onCancel}
        />
      ) : null}

      {(status === 'arrived_at_pickup' || status === 'arrived_at_drop') &&
      order.activeWaiting?.freeWaitingUntil ? (
        <WaitingBar
          className="mt-4"
          arrivedAt={order.activeWaiting.startedAt}
          freeWaitingUntil={order.activeWaiting.freeWaitingUntil}
          ratePerMinute={order.activeWaiting.ratePerMinute}
          stopType={order.activeWaiting.stopType}
        />
      ) : null}

      {locationStale ? <StaleLocationBanner recordedAt={order.driverLocationRecordedAt} /> : null}

      {onPayOnline && order.payment.dueOnline ? (
        <PayOnlineCard amount={order.pricing.payable} prepaid={prepaymentDue} onPay={onPayOnline} />
      ) : null}

      {pin ? <PinCard pin={pin} /> : null}

      <TripSummaryCard order={order} onOpenDetails={onOpenDetails} />

      {isSearching && !order.noDriverFound && !prepaymentDue ? <TipCard order={order} /> : null}

      {order.driver || !isSearching ? (
        <DriverCard
          order={order}
          onCall={order.driver?.phone ? onContactDriver : undefined}
          onChat={canChat ? onChat : undefined}
          onMore={onOpenDetails}
        />
      ) : null}

      {order.deliveryOtp && isOnTheRoad && order.stops.length <= 1 ? (
        <ShareTrackingCard
          deliveryOtp={order.deliveryOtp}
          isSharing={isSharing}
          onShare={() => onShare()}
        />
      ) : null}

      {order.stops.length > 1 ? (
        <StopProgressList stops={order.stops} onShare={(stop) => onShare(stop.id, stop.code)} />
      ) : null}
    </>
  );
}

function StaleLocationBanner({ recordedAt }: { recordedAt: string | null }) {
  const now = useNow(30_000);
  const parsed = recordedAt ? Date.parse(recordedAt) : Number.NaN;
  const minutes = Number.isFinite(parsed) ? Math.max(1, Math.floor((now - parsed) / 60_000)) : null;
  const message =
    minutes != null
      ? `Driver location last updated ${minutes} min ago.`
      : 'Driver location is temporarily out of date.';

  return (
    <AppView row className="mt-3 items-center gap-2 rounded-xl bg-surface-muted px-3 py-2">
      <Icon name="clock" size={14} tone="icon-subtle" />
      <AppText className="flex-1 text-[12px] text-muted">{message}</AppText>
    </AppView>
  );
}

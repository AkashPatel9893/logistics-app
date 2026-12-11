import { AnimatedView } from '@/components/layout';
import { AppPressable, AppText, AppView, Button, Icon } from '@/components/ui';
import { useNow } from '@/hooks/use-now';
import { type Order } from '@/types/api-models';
import { DURATION, FadeIn } from '@/theme/motion';

import { canRebook, useRebook } from '../hooks/use-rebook';
import { type LiveEta } from '../tracking-geometry';
import { liveEtaCopy, ORDER_STAGE_HEADLINE } from '../order-stage-labels';
import { PayOnlineCard } from './pay-online-card';
import { ShareTrackingCard } from './share-tracking-card';
import { StopProgressList } from './stop-progress-list';
import { TipCard } from './tip-card';
import { DriverCard, PinCard, TripSummaryCard } from './tracking-cards';
import { SearchProgressBar, TrackingProgressBar } from './tracking-timeline';
import { WaitingBar } from './waiting-bar';

const CHAT_STATUSES = new Set<Order['status']>([
  'heading_to_pickup',
  'arrived_at_pickup',
  'pickup_complete',
  'arrived_at_drop',
  'awaiting_payment',
]);

/** Chat with the driver is open from pickup until the order is paid. */
export function canChatOnOrder(order: Order): boolean {
  return Boolean(order.driver) && CHAT_STATUSES.has(order.status);
}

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
  onCancelTrip?: () => void;
  onShare: (stopId?: string, code?: string) => void;
  /** Set when online payment is on: opens Checkout for this order. */
  onPayOnline?: () => void;
  /** Unread driver messages, for the count on Message. */
  chatUnread?: number;
}

/**
 * The live trip sheet: a centred headline ("Pickup in 3 min"), the PIN in a brand card, the
 * extra-for-a-faster-pickup card while searching, the trip card and the driver card (both with
 * "···" for Trip details, which holds the payment, share, help and cancel), then the receiver's
 * code or the stops. While searching it reads only "Looking for drivers", also after the first
 * round finds nobody: the backend keeps re-offering the trip until the search window ends, then
 * cancels it. Cancelling is in "···" (Trip details).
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
  onCancelTrip,
  onShare,
  onPayOnline,
  chatUnread = 0,
}: TrackingSheetContentProps) {
  const { status } = order;
  const isSearching = status === 'searching';
  const searchNow = useNow(15_000, isSearching);
  const { rebook, rebookingId } = useRebook();
  const isAutoCancelled = status === 'cancelled' && order.cancelReasonCode === 'NO_DRIVER_FOUND';
  const canChat = canChatOnOrder(order);
  const etaCopy = liveEta ? liveEtaCopy(status, liveEta, order.stops.length > 1) : null;
  const pin = activePickupPin(order);
  const driverName = order.driver?.name;

  const prepaymentDue = order.payment.prepaymentDue;
  const searchStartedMs = order.requestedAt
    ? Date.parse(order.requestedAt)
    : order.createdAt
      ? Date.parse(order.createdAt)
      : Number.NaN;
  const isTakingLonger =
    isSearching &&
    !prepaymentDue &&
    (order.noDriverFound ||
      (Number.isFinite(searchStartedMs) && searchNow - searchStartedMs >= 60_000));
  const headline = prepaymentDue
    ? 'Waiting for payment'
    : isAutoCancelled
      ? 'No driver found'
      : isSearching
        ? 'Looking for drivers'
        : (etaCopy?.headline ?? ORDER_STAGE_HEADLINE[status]);
  const detail = prepaymentDue
    ? `Booking #${order.number}`
    : isAutoCancelled
      ? 'Nobody accepted in time, so we cancelled this trip. You have not been charged.'
      : isTakingLonger
        ? 'Taking longer than usual to find a driver. You can wait a bit or cancel anytime.'
        : isSearching
          ? 'Matching you with a nearby driver'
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
          <AppText className="text-label-sm text-muted">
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
          className="text-center text-heading-sm font-bold tracking-tight text-foreground"
        >
          {headline}
        </AppText>
        {detail ? (
          <AppText className="mt-1 text-center text-label-md text-muted">{detail}</AppText>
        ) : null}
      </AnimatedView>

      {isAutoCancelled && canRebook(order) ? (
        <Button
          label="Book again"
          variant="secondary"
          size="md"
          className="mt-4"
          loading={rebookingId === order.id}
          onPress={() => void rebook(order)}
        />
      ) : isSearching && !prepaymentDue && order.requestedAt && order.searchExpiresAt ? (
        <SearchProgressBar startedAt={order.requestedAt} endsAt={order.searchExpiresAt} />
      ) : (
        <TrackingProgressBar stage={status} />
      )}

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

      {isSearching && !prepaymentDue ? <TipCard order={order} /> : null}

      {isSearching && onCancelTrip ? (
        <Button
          label="Cancel trip"
          variant="destructive-soft"
          size="md"
          className="mt-4"
          onPress={onCancelTrip}
        />
      ) : null}

      {order.driver || !isSearching ? (
        <DriverCard
          order={order}
          onCall={order.driver?.phone ? onContactDriver : undefined}
          onChat={canChat ? onChat : undefined}
          chatUnread={chatUnread}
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
      <AppText className="flex-1 text-label-xs text-muted">{message}</AppText>
    </AppView>
  );
}

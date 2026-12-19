import { useState } from 'react';

import { AnimatedView } from '@/components/layout';
import { AppPressable, AppText, AppView, Icon, StatusTag } from '@/components/ui';
import { useNow } from '@/hooks/use-now';
import { DURATION, FadeIn } from '@/theme/motion';
import type { Order } from '@/types/api-models';

import { getOrderDueNow } from '../order-amount';
import { formatPaymentSplitLine, liveEtaCopy, ORDER_STAGE_HEADLINE } from '../order-stage-labels';
import type { LiveEta } from '../tracking-geometry';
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

/** Chat with the driver is open from assignment until the order is delivered or cancelled. */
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
  locationRecordedAt?: string | null;
  isRefetchError: boolean;
  isSharing: boolean;
  isOnTheRoad: boolean;
  onRetryRefresh: () => void;
  onContactDriver: () => void;
  onChat: () => void;
  onOpenDetails: () => void;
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
 * code or the stops.
 */
export function TrackingSheetContent({
  order,
  liveEta,
  locationStale,
  locationRecordedAt,
  isRefetchError,
  isSharing,
  isOnTheRoad,
  onRetryRefresh,
  onContactDriver,
  onChat,
  onOpenDetails,
  onShare,
  onPayOnline,
  chatUnread = 0,
}: TrackingSheetContentProps) {
  const { status } = order;
  const isSearching = status === 'searching';
  const canChat = canChatOnOrder(order);
  const etaCopy = liveEta ? liveEtaCopy(status, liveEta, order.stops.length > 1) : null;
  const pin = activePickupPin(order);
  const driverName = order.driver?.name;

  // A driver was assigned to this order and it is searching again: the driver cancelled and Ryno
  // is finding another, so say so instead of a plain "Matching you with a nearby driver".
  const [hadDriverFor, setHadDriverFor] = useState<string | null>(null);
  if (order.driver && hadDriverFor !== order.id) setHadDriverFor(order.id);
  const driverCancelled = isSearching && hadDriverFor === order.id;

  const prepaymentDue = order.payment.prepaymentDue;
  const dueNow = getOrderDueNow(order);
  const splitLine = formatPaymentSplitLine(order);
  const headline = prepaymentDue
    ? 'Waiting for payment'
    : isSearching
      ? 'Looking for drivers'
      : (etaCopy?.headline ?? ORDER_STAGE_HEADLINE[status]);
  const detail = prepaymentDue
    ? `Booking #${order.number}`
    : isSearching
      ? driverCancelled
        ? 'Your driver cancelled. Finding you another driver.'
        : 'Matching you with a nearby driver'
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
        {order.isPriority ? (
          <StatusTag label="Priority" tone="brand" className="mt-2 self-center" />
        ) : null}
      </AnimatedView>

      {isSearching && !prepaymentDue && order.requestedAt && order.searchExpiresAt ? (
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

      {locationStale ? (
        <StaleLocationBanner recordedAt={locationRecordedAt ?? order.driverLocationRecordedAt} />
      ) : null}

      {onPayOnline && order.payment.dueOnline && (dueNow == null || dueNow > 0) ? (
        <PayOnlineCard
          amount={dueNow}
          prepaid={prepaymentDue}
          splitNote={splitLine}
          onPay={onPayOnline}
        />
      ) : null}

      {splitLine && !(onPayOnline && order.payment.dueOnline && (dueNow == null || dueNow > 0)) ? (
        <AppView
          row
          className="mt-3 items-center gap-2 rounded-2xl border border-brand/25 bg-brand-soft/45 px-3.5 py-2.5"
        >
          <Icon name="wallet" size={16} tone="brand" />
          <AppText className="flex-1 text-label-sm font-medium text-foreground">
            {splitLine}
          </AppText>
        </AppView>
      ) : null}

      {pin ? <PinCard pin={pin} /> : null}

      <TripSummaryCard order={order} onOpenDetails={onOpenDetails} />

      {isSearching && !prepaymentDue ? <TipCard order={order} /> : null}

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
  const isWeakNetwork = minutes === null || minutes >= 2;
  const message =
    minutes === null
      ? "Driver's network is weak · waiting for live location"
      : minutes >= 2
        ? `Driver's network is weak · last seen ${minutes} min ago`
        : `Updated ${minutes} min ago`;

  return (
    <AppView
      row
      className={
        isWeakNetwork
          ? 'mt-3 items-center gap-2 rounded-xl bg-warning-soft px-3 py-2'
          : 'mt-3 items-center gap-2 rounded-xl bg-surface-muted px-3 py-2'
      }
    >
      <Icon name="clock" size={14} tone={isWeakNetwork ? 'warning' : 'icon-subtle'} />
      <AppText
        className={
          isWeakNetwork
            ? 'flex-1 text-label-xs font-medium text-warning'
            : 'flex-1 text-label-xs text-muted'
        }
      >
        {message}
      </AppText>
    </AppView>
  );
}

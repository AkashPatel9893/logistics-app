import { useState } from 'react';

import { FocusAwareStatusBar, useAppSafeAreaInsets } from '@/components/layout';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { ONLINE_PAYMENTS_ENABLED } from '@/constants/env';
import { goBack, useIsFocused, useLocalSearchParams, useRouter } from '@/services/navigation';

import { OrderDetails } from '../components/order-details';
import { TrackingMap } from '../components/tracking-map';
import { TrackingSheet, useTrackingSheetHeight } from '../components/tracking-sheet';
import {
  activePickupPin,
  canChatOnOrder,
  TrackingSheetContent,
} from '../components/tracking-sheet-content';
import {
  TrackingErrorState,
  TrackingNotFoundState,
  TrackingSkeleton,
} from '../components/tracking-status-fallback';
import { CancelTripSheet } from '../components/cancel-trip-sheet';
import { TripDetailsSheet } from '../components/trip-details-sheet';
import { BookingCancelledSheet, ShareStopSheet } from '../components/trip-sheets';
import { useOrderChat } from '../api/use-order-chat';
import { useOrderTracking } from '../hooks/use-order-tracking';
import { useOrderTrackingActions } from '../hooks/use-order-tracking-actions';
import { canRebook, useRebook } from '../hooks/use-rebook';
import { isCancellableOrder, isFinishedOrder, isOnTheRoadOrder } from '../order-stage-labels';

/** How often the tracking screen checks for new driver messages. */
const CHAT_UNREAD_POLL_MS = 20_000;

/** The map's floating buttons sit in this band under the status bar. */
const FLOATING_BAR = 64;

export function OrderTrackingScreen() {
  const isFocused = useIsFocused();
  const router = useRouter();
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const { orderQuery, order, map, liveEta, locationStale } = useOrderTracking(orderId);
  const [sheet, setSheet] = useState<'details' | 'cancel' | 'share' | null>(null);
  const [showCancelled, setShowCancelled] = useState(false);
  const sheetHeight = useTrackingSheetHeight();
  const insets = useAppSafeAreaInsets();
  const { rebook, rebookingId } = useRebook();
  const chat = useOrderChat(
    order && canChatOnOrder(order) ? order.id : undefined,
    CHAT_UNREAD_POLL_MS,
  );
  const actions = useOrderTrackingActions(order, {
    onCancelled: () => {
      setSheet(null);
      setShowCancelled(true);
    },
  });

  if (orderQuery.isPending) return <TrackingSkeleton onBack={() => goBack(router)} />;

  if (orderQuery.isError && !order) {
    return (
      <TrackingErrorState
        error={orderQuery.error}
        orderId={orderId}
        onRetry={() => void orderQuery.refetch()}
        onHome={() => router.replace('/home')}
      />
    );
  }

  if (!order) return <TrackingNotFoundState onHome={() => router.replace('/home')} />;

  if (isFinishedOrder(order.status)) {
    return (
      <>
        <OrderDetails
          order={order}
          rating={actions.userRating ?? order.rating}
          isRating={actions.isRating}
          onBack={() => goBack(router)}
          onHelp={() => router.push({ pathname: '/support', params: { orderId: order.id } })}
          onRate={actions.handleRate}
          onRebook={canRebook(order) ? () => void rebook(order) : undefined}
          isRebooking={rebookingId === order.id}
          routePaused={!isFocused}
        />
        <BookingCancelledSheet
          visible={showCancelled}
          onClose={() => setShowCancelled(false)}
          orderNumber={order.number}
          fee={order.cancellationFee}
        />
      </>
    );
  }

  const shareableStops = order.stops.filter((s) => s.status !== 'completed' && s.id);
  const handleHeaderShare = () => {
    if (order.stops.length <= 1) {
      void actions.handleShare(order.stops[0]?.id || undefined);
    } else if (shareableStops.length === 1) {
      void actions.handleShare(shareableStops[0].id, shareableStops[0].code);
    } else if (shareableStops.length > 1) {
      setSheet('share');
    } else if (order.stops[0]?.id) {
      void actions.handleShare(order.stops[0].id, order.stops[0].code);
    }
  };

  const openSupport = () => router.push({ pathname: '/support', params: { orderId: order.id } });
  // A "no driver found" order is still cancellable by the customer (backend CUSTOMER_CANCELLABLE).
  const isCancellable = isCancellableOrder(order.status);

  return (
    <AppView className="flex-1 bg-canvas">
      <FocusAwareStatusBar />
      <TrackingMap
        map={map}
        vehicleName={order.vehicle.name}
        viaStops={order.route.slice(1, -1).map((point, i) => ({
          point,
          done: order.stops[i]?.status === 'completed',
        }))}
        topInset={insets.top + FLOATING_BAR}
        bottomInset={sheetHeight}
        routePaused={!isFocused}
      />

      <AppView
        row
        pointerEvents="box-none"
        className="absolute inset-x-0 top-0 z-10 items-center justify-between px-4 pt-safe-offset-2"
      >
        <AppPressable
          onPress={() => goBack(router)}
          accessibilityRole="button"
          accessibilityLabel="Back"
          className="size-12 items-center justify-center rounded-full bg-surface shadow-card"
        >
          <Icon name="chevron.down" size={20} tone="foreground" />
        </AppPressable>
        <AppPressable
          onPress={handleHeaderShare}
          disabled={actions.isSharing}
          accessibilityRole="button"
          accessibilityLabel="Share trip"
          className="h-12 flex-row items-center gap-2 rounded-full bg-surface px-4 shadow-card"
        >
          <Icon name="square.and.arrow.up" size={16} tone="foreground" />
          <AppText className="text-label-md font-medium text-foreground">Share trip</AppText>
        </AppPressable>
      </AppView>

      <TrackingSheet>
        <TrackingSheetContent
          order={order}
          liveEta={liveEta}
          locationStale={locationStale}
          isRefetchError={orderQuery.isRefetchError}
          isSharing={actions.isSharing}
          isOnTheRoad={isOnTheRoadOrder(order.status)}
          onRetryRefresh={() => void orderQuery.refetch()}
          onContactDriver={actions.handleContactDriver}
          onChat={() => router.push({ pathname: '/order-chat', params: { orderId: order.id } })}
          chatUnread={chat.data?.unreadCount ?? 0}
          onOpenDetails={() => setSheet('details')}
          onShare={(stopId, code) => void actions.handleShare(stopId, code)}
          onPayOnline={
            ONLINE_PAYMENTS_ENABLED
              ? () =>
                  router.push({
                    pathname: '/checkout',
                    params: { for: 'order', orderId: order.id },
                  })
              : undefined
          }
        />
      </TrackingSheet>

      <TripDetailsSheet
        visible={sheet === 'details'}
        onClose={() => setSheet(null)}
        order={order}
        pin={activePickupPin(order)}
        isCancellable={isCancellable}
        isCancelling={actions.isCancelling}
        isSharing={actions.isSharing}
        onCancel={() => setSheet('cancel')}
        onShare={() => {
          setSheet(null);
          handleHeaderShare();
        }}
        onHelp={() => {
          setSheet(null);
          openSupport();
        }}
      />
      <CancelTripSheet
        visible={sheet === 'cancel'}
        onClose={() => setSheet(null)}
        hasDriver={Boolean(order.driver)}
        isCancelling={actions.isCancelling}
        onSubmit={actions.handleCancel}
      />
      <ShareStopSheet
        visible={sheet === 'share'}
        onClose={() => setSheet(null)}
        stops={shareableStops}
        onSelectStop={(stop) => {
          setSheet(null);
          void actions.handleShare(stop.id, stop.code);
        }}
      />
    </AppView>
  );
}

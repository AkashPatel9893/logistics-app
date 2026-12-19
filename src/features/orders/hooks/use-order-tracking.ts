import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { useOrder } from '@/features/orders/api/use-order-queries';
import { useLiveTracking } from '@/features/orders/hooks/use-live-tracking';
import { useOnAppForeground } from '@/hooks/use-app-state';
import { useNow } from '@/hooks/use-now';
import type { GeoPoint, Order } from '@/types/api-models';

import { buildLiveEta, buildTrackingMap, DRIVER_LOCATION_FRESH_MS } from '../tracking-geometry';
import { useRoadTracking } from './use-road-tracking';

const COUNTDOWN_TICK_MS = 10_000;

interface LastKnownDriverState {
  key: string;
  position: GeoPoint | null;
  heading: number | null;
  recordedAt: string | null;
}

function samePoint(a: GeoPoint | null, b: GeoPoint | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.latitude === b.latitude && a.longitude === b.longitude;
}

function resolveLiveDriverLocation(
  order: Order | undefined,
  pushedDriver: ReturnType<typeof useLiveTracking>,
  now: number,
  fallbackRecordedAt: string | null,
) {
  const socketTime = Date.parse(pushedDriver?.recordedAt ?? '');
  const apiTime = Date.parse(order?.driverLocationRecordedAt ?? '');
  const socketIsNewest =
    pushedDriver?.position != null &&
    Number.isFinite(socketTime) &&
    (!Number.isFinite(apiTime) || socketTime >= apiTime);
  const latestPosition = socketIsNewest
    ? pushedDriver.position
    : (order?.driverLocation ?? pushedDriver?.position ?? null);
  const latestRecordedAt = socketIsNewest
    ? pushedDriver.recordedAt
    : (order?.driverLocationRecordedAt ?? pushedDriver?.recordedAt ?? fallbackRecordedAt);
  const locationTime = Date.parse(latestRecordedAt ?? '');
  const isCurrent = Number.isFinite(locationTime) && now - locationTime <= DRIVER_LOCATION_FRESH_MS;

  return {
    isCurrent,
    latestPosition,
    latestRecordedAt,
    latestHeading: pushedDriver?.heading ?? null,
  };
}

function mergeLiveEta(
  order: Order,
  pushedDriver: ReturnType<typeof useLiveTracking>,
): Order['liveEta'] {
  const socketEta = pushedDriver?.eta ?? null;
  if (!socketEta) return order.liveEta;
  const apiComputed = order.liveEta?.computedAt ?? 0;
  const socketComputed = socketEta.computedAt ?? 0;
  if (order.liveEta && apiComputed > socketComputed) return order.liveEta;
  const toPickup =
    socketEta.targetStopSequence != null
      ? socketEta.targetStopSequence === 1
      : order.status === 'heading_to_pickup';
  return {
    seconds: socketEta.seconds,
    meters: socketEta.meters,
    toPickup,
    computedAt: socketEta.computedAt,
  };
}

export function useOrderTracking(orderId: string | undefined) {
  const queryClient = useQueryClient();
  const orderQuery = useOrder(orderId);
  const order = orderQuery.data;
  const isLive = order
    ? order.status !== 'delivered' &&
      order.status !== 'cancelled' &&
      order.status !== 'delivery_failed' &&
      order.status !== 'payment_failed'
    : false;
  const isTrackingDriver =
    order?.status === 'heading_to_pickup' ||
    order?.status === 'arrived_at_pickup' ||
    order?.status === 'pickup_complete' ||
    order?.status === 'arrived_at_drop';

  const pushedDriver = useLiveTracking(order?.tripId && isLive ? order.tripId : null, () => {
    if (!orderId) return;
    queryClient.invalidateQueries({ queryKey: queryKeys.order(orderId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.orders });
  });

  const handleForeground = useCallback(() => {
    if (!orderId || !isLive) return;
    void queryClient.invalidateQueries({ queryKey: queryKeys.order(orderId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
    void queryClient.invalidateQueries({ queryKey: queryKeys.orderPages });
  }, [isLive, orderId, queryClient]);

  useOnAppForeground(handleForeground);
  const now = useNow(COUNTDOWN_TICK_MS);
  const trackingKey = `${order?.id ?? ''}:${order?.tripId ?? ''}`;

  const [lastKnown, setLastKnown] = useState<LastKnownDriverState>({
    key: trackingKey,
    position: null,
    heading: null,
    recordedAt: null,
  });

  const cachedForTrip = lastKnown.key === trackingKey ? lastKnown : null;
  const { isCurrent, latestPosition, latestRecordedAt, latestHeading } = resolveLiveDriverLocation(
    order,
    pushedDriver,
    now,
    cachedForTrip?.recordedAt ?? null,
  );

  const effectivePosition = latestPosition ?? cachedForTrip?.position ?? null;
  const effectiveHeading = latestHeading ?? cachedForTrip?.heading ?? null;
  const effectiveRecordedAt = latestRecordedAt ?? cachedForTrip?.recordedAt ?? null;

  if (
    lastKnown.key !== trackingKey ||
    !samePoint(lastKnown.position, effectivePosition) ||
    lastKnown.heading !== effectiveHeading ||
    lastKnown.recordedAt !== effectiveRecordedAt
  ) {
    setLastKnown({
      key: trackingKey,
      position: effectivePosition,
      heading: effectiveHeading,
      recordedAt: effectiveRecordedAt,
    });
  }

  const locationStale = Boolean(order?.tripId && isTrackingDriver && !isCurrent);
  const road = useRoadTracking(order, effectivePosition, {
    heading: effectiveHeading,
    isStale: locationStale,
  });

  const arrivedDropIndex = order ? order.stops.findIndex((stop) => stop.status === 'arrived') : -1;
  const orderWithLiveEta = order ? { ...order, liveEta: mergeLiveEta(order, pushedDriver) } : null;

  const rawMap = order
    ? buildTrackingMap(
        order.status === 'arrived_at_drop' &&
          order.stops.length > 1 &&
          !order.stops.some((stop) => stop.status === 'arrived')
          ? 'pickup_complete'
          : order.status,
        order.status === 'arrived_at_pickup' || order.status === 'arrived_at_drop'
          ? order.route
          : road.route,
        road.live,
        arrivedDropIndex >= 0 ? arrivedDropIndex : undefined,
        { locationStale },
      )
    : null;

  const rawHeading = rawMap?.driverHeading ?? null;
  const [lastHeading, setLastHeading] = useState<{ key: string; value: number | null }>({
    key: trackingKey,
    value: rawHeading,
  });
  if (lastHeading.key !== trackingKey) {
    setLastHeading({ key: trackingKey, value: rawHeading });
  } else if (rawHeading !== null && rawHeading !== lastHeading.value) {
    setLastHeading({ key: trackingKey, value: rawHeading });
  }
  const preservedHeading =
    lastHeading.key === trackingKey ? (rawHeading ?? lastHeading.value) : rawHeading;

  const map =
    rawMap && rawMap.driverPosition ? { ...rawMap, driverHeading: preservedHeading } : rawMap;

  return {
    orderQuery,
    order,
    locationStale,
    locationRecordedAt: effectiveRecordedAt,
    map,
    liveEta: orderWithLiveEta && isCurrent ? buildLiveEta(orderWithLiveEta, road.live, now) : null,
  };
}

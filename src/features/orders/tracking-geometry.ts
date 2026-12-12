import type { DriverLocation, GeoPoint, Order, OrderStatus } from '@/types/api-models';
import {
  computeBounds,
  distanceKm,
  headingAlongPath,
  estimateMinutesFromKm,
  pathDistanceKm,
  remainingPath,
  type GeoBounds,
} from '@/utils/geo';

/**
 * How old the driver's last fix may be before the customer sees "Updated X min ago" and loses the
 * ETA. The driver app reports every 20 s while moving but only every 3 min while waiting at a stop
 * (`WAITING_REPORT_INTERVAL_MS` in logistics-driver-app `background-location.ts`), so this must stay
 * above 3 min plus network slack. The backend's own `stale` flag (older than 30 s) is not used: it
 * would mark every waiting driver stale.
 */
export const DRIVER_LOCATION_FRESH_MS = 240_000;

/** A hairline margin (about 40 m) so the route fills the map; the camera padding keeps markers clear. */
const ROUTE_MARGIN = 0.0004;

const STRAIGHT_TO_ROAD_FACTOR = 1.3;

export interface TrackingDriverLocation extends DriverLocation {
  completedPath?: GeoPoint[];
  heading?: number | null;
}

export interface TrackingMapState {
  route: GeoPoint[];
  /** Traveled portion of the active route behind the driver, rendered muted/greyed. */
  completedRoute?: GeoPoint[];
  bounds: GeoBounds | undefined;
  endMarker: 'pickup' | 'drop';
  showEndMarker?: boolean;
  showStartMarker: boolean;
  driverPosition: GeoPoint | null;
  driverHeading: number | null;
  locationStale?: boolean;
  showRoute: boolean;
  routeMuted: boolean;
  arrived: boolean;
}

export interface LiveEta {
  minutes: number | null;
  distanceKm: number;
}

function resolveDriverHeading(live: TrackingDriverLocation | null): number | null {
  if (!live) return null;
  return live.heading ?? headingAlongPath(live.path);
}

export function buildTrackingMap(
  status: OrderStatus,
  route: GeoPoint[],
  live: TrackingDriverLocation | null,
  arrivedDropIndex?: number,
  options?: { locationStale?: boolean },
): TrackingMapState | null {
  if (status === 'cancelled' || route.length < 2) return null;
  const pickup = route[0];
  const locationStale = Boolean(options?.locationStale);

  if (status === 'arrived_at_pickup' || status === 'arrived_at_drop') {
    const isPickup = status === 'arrived_at_pickup';
    const stop = isPickup
      ? pickup
      : (route[(arrivedDropIndex ?? route.length - 2) + 1] ?? route[route.length - 1]);
    return {
      route: [stop],
      completedRoute: [],
      bounds: computeBounds([stop], 0.002),
      endMarker: isPickup ? 'pickup' : 'drop',
      showStartMarker: false,
      driverPosition: live?.location ?? null,
      driverHeading: resolveDriverHeading(live),
      locationStale,
      showRoute: false,
      routeMuted: false,
      arrived: true,
    };
  }

  if (status === 'delivered') {
    return {
      route,
      completedRoute: [],
      bounds: computeBounds(route, ROUTE_MARGIN),
      endMarker: 'drop',
      showStartMarker: true,
      driverPosition: null,
      driverHeading: null,
      locationStale: false,
      showRoute: true,
      routeMuted: true,
      arrived: false,
    };
  }

  if (status === 'heading_to_pickup') {
    const path = live?.leg === 'to_pickup' ? live.path : [pickup];
    const shown = path.length >= 2 ? path : route;
    const completedRoute =
      live?.leg === 'to_pickup' && live.completedPath && live.completedPath.length >= 2
        ? live.completedPath
        : [];
    return {
      route: shown,
      completedRoute,
      bounds: computeBounds(shown, ROUTE_MARGIN),
      endMarker: path.length >= 2 ? 'pickup' : 'drop',
      showStartMarker: path.length < 2,
      driverPosition: live?.location ?? null,
      driverHeading: resolveDriverHeading(live),
      locationStale,
      showRoute: true,
      routeMuted: false,
      arrived: false,
    };
  }

  const isToDrop = status === 'pickup_complete';
  let remaining = isToDrop && live?.leg === 'to_drop' && live.path.length >= 2 ? live.path : null;
  let completedRoute =
    isToDrop && live?.leg === 'to_drop' && live.completedPath && live.completedPath.length >= 2
      ? live.completedPath
      : [];

  if (isToDrop && live?.leg === 'to_drop' && !remaining && route.length >= 2) {
    const split = remainingPath(route, live.location);
    if (split.path.length >= 2) remaining = split.path;
    if (split.completed.length >= 2) completedRoute = split.completed;
  }

  const shown = remaining ?? route;

  return {
    route: shown,
    completedRoute,
    bounds: computeBounds(shown, ROUTE_MARGIN),
    endMarker: 'drop',
    showStartMarker: status === 'searching',
    driverPosition: isToDrop ? (live?.location ?? null) : null,
    driverHeading: isToDrop ? resolveDriverHeading(live) : null,
    locationStale: isToDrop ? locationStale : false,
    showRoute: true,
    routeMuted: false,
    arrived: false,
  };
}

export function buildLiveEta(
  order: Order,
  live: DriverLocation | null,
  now: number,
): LiveEta | null {
  const isToPickup = order.status === 'heading_to_pickup';
  if (!live || (!isToPickup && order.status !== 'pickup_complete')) return null;

  const eta = order.liveEta?.toPickup === isToPickup ? order.liveEta : null;
  const toMinutes = (seconds: number) => Math.max(1, Math.ceil(seconds / 60));
  const isMultiStop = !isToPickup && order.stops.length > 1;
  if (isMultiStop) {
    if (!eta) {
      const nextIndex = order.stops.findIndex(
        (stop) => stop.status !== 'completed' && stop.status !== 'failed',
      );
      const nextStop = nextIndex >= 0 ? order.route[nextIndex + 1] : undefined;
      if (!nextStop) return null;
      const km = distanceKm(live.location, nextStop) * STRAIGHT_TO_ROAD_FACTOR;
      return { minutes: estimateMinutesFromKm(km), distanceKm: km };
    }
    const elapsedSeconds = eta.computedAt ? Math.max(0, (now - eta.computedAt) / 1000) : 0;
    return {
      minutes: toMinutes(Math.max(0, eta.seconds - elapsedSeconds)),
      distanceKm: eta.meters / 1000,
    };
  }

  const distance =
    pathDistanceKm(live.path) * (live.path.length <= 2 ? STRAIGHT_TO_ROAD_FACTOR : 1);
  if (!eta) return { minutes: estimateMinutesFromKm(distance), distanceKm: distance };
  const secondsPerKm = eta.meters > 0 ? eta.seconds / (eta.meters / 1000) : null;
  return {
    minutes: toMinutes(secondsPerKm !== null ? secondsPerKm * distance : eta.seconds),
    distanceKm: distance,
  };
}

import { useEffect, useRef, useState } from 'react';

import {
  AnimatedRoutePolyline,
  AppMapCamera,
  type AppMapCameraRef,
  AppMapMarker,
  type AppMapViewRef,
  AppMapPolyline,
  AppMapView,
  asMapLayer,
} from '@/components/media';
import { AppText, AppView, Icon, MapFab } from '@/components/ui';
import { useGlidingPosition } from '@/hooks/use-gliding-position';
import { useThemeColor } from '@/theme/use-theme-color';
import { pathDistanceKm, type GeoBounds, type GeoPoint } from '@/utils/geo';

import type { TrackingMapState } from '../tracking-geometry';
import { DropMarker, PickupMarker, VehicleMarker } from './map-markers';

// Room around the route when framing it: pins are drawn centred on their point, so the sides need
// more than half a pin's width or a pin at the edge is cut off (as the drop pin was on wide trips).
const MAP_PADDING = { top: 48, left: 56, right: 56, bottom: 32 };
/** Follow view: close in, tilted, turned to the driver's direction (like a navigation view). */
const FOLLOW_ZOOM = 17;
const FOLLOW_PITCH = 45;
const FOLLOW_MS = 900;

// asMapLayer: AppMapView draws it inside the map (an unmarked child is an overlay outside it).
const GlidingDriverMarker = asMapLayer(function GlidingDriverMarker({
  position,
  heading,
  vehicleName,
}: {
  position: GeoPoint | null;
  heading: number | null;
  vehicleName: string;
}) {
  const [lastHeading, setLastHeading] = useState<number | null>(heading);
  if (heading !== null && heading !== lastHeading) {
    setLastHeading(heading);
  }
  const effectiveHeading = heading ?? lastHeading;
  const glidingDriver = useGlidingPosition(position, effectiveHeading);
  if (!glidingDriver.position) return null;

  return (
    <AppMapMarker
      key="driver-vehicle-marker"
      coordinate={glidingDriver.position}
      title="Your driver"
      rotation={glidingDriver.heading ?? effectiveHeading ?? 0}
      flat
      zIndex={2}
    >
      <VehicleMarker vehicleName={vehicleName} />
    </AppMapMarker>
  );
});

function useStableMapBounds(map: TrackingMapState | null): GeoBounds | undefined {
  const remainingBucket = map
    ? Math.floor(Math.log(Math.max(pathDistanceKm(map.route), 0.1)) / Math.log(1.5))
    : 0;
  const fitKey = map
    ? `${map.arrived ? `${map.route[0].latitude}:${map.route[0].longitude}` : ''}:${map.arrived}:${map.endMarker}:${map.showStartMarker}:${map.driverPosition ? 'live' : 'idle'}:${remainingBucket}`
    : '';
  const [fit, setFit] = useState<{ key: string; bounds: GeoBounds | undefined }>({
    key: fitKey,
    bounds: map?.bounds,
  });
  if (fit.key !== fitKey) setFit({ key: fitKey, bounds: map?.bounds });
  return fit.bounds;
}

export interface TrackingMapProps {
  map: TrackingMapState | null;
  vehicleName: string;
  viaStops?: { point: GeoPoint; done: boolean }[];
  bottomInset?: number;
  /** Room kept clear at the top for the floating buttons. */
  topInset?: number;
  /** Pause the route sweep, e.g. while another screen covers this one. */
  routePaused?: boolean;
}

export function TrackingMap({
  map,
  vehicleName,
  viaStops = [],
  bottomInset = 0,
  topInset = 0,
  routePaused = false,
}: TrackingMapProps) {
  const brandColor = useThemeColor('brand');
  const mutedColor = useThemeColor('subtle');
  const bounds = useStableMapBounds(map);
  const cameraRef = useRef<AppMapCameraRef>(null);
  const mapRef = useRef<AppMapViewRef>(null);
  // Follow the driver: the camera rides along, tilted and turned to their direction. Any touch on
  // the map, or Recenter, goes back to the whole-route view.
  const [isFollowing, setIsFollowing] = useState(false);
  const driverPosition = map?.driverPosition ?? null;
  const driverHeading = map?.driverHeading ?? null;
  const canFollow = Boolean(driverPosition) && !map?.arrived;
  const following = isFollowing && canFollow;

  useEffect(() => {
    if (!following || !driverPosition) return;
    void mapRef.current?.setCameraPosition({
      coordinates: driverPosition,
      zoom: FOLLOW_ZOOM,
      pitch: FOLLOW_PITCH,
      heading: driverHeading ?? undefined,
      duration: FOLLOW_MS,
    });
  }, [following, driverPosition, driverHeading]);

  if (!map) {
    return (
      <AppView center className="flex-1 bg-surface-muted">
        <AppText className="text-label-sm text-subtle">This order was cancelled</AppText>
      </AppView>
    );
  }

  const { route, endMarker, showStartMarker, showRoute, routeMuted, locationStale } = map;
  const completedRoute = map.completedRoute ?? [];
  const routeColor = routeMuted ? mutedColor : brandColor;
  const padding = {
    ...MAP_PADDING,
    top: MAP_PADDING.top + topInset,
    bottom: MAP_PADDING.bottom + bottomInset,
  };

  return (
    <AppView className="flex-1 overflow-hidden">
      <AppMapView
        ref={mapRef}
        className="flex-1 overflow-hidden"
        onUserGesture={() => setIsFollowing(false)}
      >
        {/* No route framing while following, or each refit would pull the camera off the driver. */}
        {bounds && !following ? (
          <AppMapCamera ref={cameraRef} bounds={bounds} padding={padding} />
        ) : null}
        {showRoute && !routeMuted && completedRoute.length >= 2 ? (
          <AppMapPolyline
            key={`completed-${endMarker}`}
            coordinates={completedRoute}
            strokeColor={mutedColor}
            strokeWidth={4}
          />
        ) : null}
        {showRoute && !routeMuted && !locationStale ? (
          // A live route keeps a faint track with a bright stroke sweeping along it, so the trip
          // reads as moving; keyed by leg so the sweep restarts when the trip moves from pickup to drop.
          <AnimatedRoutePolyline
            key={`route-${endMarker}`}
            coordinates={route}
            strokeColor={brandColor}
            strokeWidth={5}
            paused={routePaused}
          />
        ) : showRoute && !routeMuted ? (
          // When driver GPS is stale, keep the remaining route vibrant orange without a motion sweep.
          <AppMapPolyline
            key={`remaining-${endMarker}`}
            coordinates={route}
            strokeColor={brandColor}
            strokeWidth={5}
          />
        ) : showRoute ? (
          <AppMapPolyline coordinates={route} strokeColor={routeColor} strokeWidth={4} />
        ) : null}
        {map.showEndMarker !== false && route.length > 0 ? (
          <AppMapMarker
            key={`end-marker-${endMarker}`}
            coordinate={route[route.length - 1]}
            title={endMarker === 'pickup' ? 'Pickup' : 'Drop'}
          >
            {endMarker === 'pickup' ? <PickupMarker /> : <DropMarker />}
          </AppMapMarker>
        ) : null}
        {showStartMarker ? (
          <AppMapMarker key="start-marker-pickup" coordinate={route[0]} title="Pickup">
            <PickupMarker />
          </AppMapMarker>
        ) : null}
        {!map.arrived &&
          viaStops.map((stop, i) => (
            <AppMapMarker key={`via-${i}`} coordinate={stop.point} title={`Stop ${i + 1}`}>
              <AppView
                center
                className={`size-7 rounded-full border-2 border-surface ${stop.done ? 'bg-success' : 'bg-brand'}`}
              >
                {stop.done ? (
                  <Icon name="checkmark" size={12} tone="brand-foreground" />
                ) : (
                  <AppText
                    maxFontSizeMultiplier={1.1}
                    className="text-label-xs font-bold text-brand-foreground"
                  >
                    {i + 1}
                  </AppText>
                )}
              </AppView>
            </AppMapMarker>
          ))}
        <GlidingDriverMarker
          position={map.driverPosition}
          heading={map.driverHeading}
          vehicleName={vehicleName}
        />
      </AppMapView>
      <AppView
        pointerEvents="box-none"
        style={{ bottom: bottomInset + 12 }}
        className="absolute right-4 gap-2.5"
      >
        {canFollow ? (
          <MapFab
            icon="location.north.fill"
            active={following}
            accessibilityLabel={following ? 'Stop following driver' : 'Follow driver'}
            onPress={() => setIsFollowing((on) => !on)}
          />
        ) : null}
        <MapFab
          icon="locate-fixed"
          accessibilityLabel="Show the whole route"
          onPress={() => {
            setIsFollowing(false);
            const target = map.bounds ?? bounds;
            if (target) void mapRef.current?.setStop({ bounds: target, padding });
          }}
        />
      </AppView>
    </AppView>
  );
}

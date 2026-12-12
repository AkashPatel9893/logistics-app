import { AnimatedRoutePolyline, AppMapCamera, AppMapMarker, AppMapView } from '@/components/media';
import { AppView } from '@/components/ui';
import type { Order } from '@/types/api-models';
import { useThemeColor } from '@/theme/use-theme-color';
import { computeBounds, type GeoPoint } from '@/utils/geo';

import { DropMarker, PickupMarker } from './map-markers';

// Room for the pin heads above each end, so the route fills the card without clipping them.
const PADDING = { top: 44, bottom: 24, left: 32, right: 32 };

function previewPoints(order: Order): GeoPoint[] {
  if (order.route.length >= 2) return order.route;
  return [order.pickup.location, order.drop.location].filter(
    (point): point is GeoPoint => point !== null,
  );
}

/**
 * A non-interactive map of the trip at the top of Trip details: the route fitted to the card with
 * a stroke sweeping along it, and the pickup and drop markers.
 */
export function TripRoutePreview({
  order,
  routePaused = false,
}: {
  order: Order;
  routePaused?: boolean;
}) {
  const routeColor = useThemeColor('brand');
  const points = previewPoints(order);
  if (points.length === 0) return null;
  const start = points[0];
  const end = points[points.length - 1];
  const hasLine = points.length >= 2;

  return (
    <AppView
      accessible={false}
      pointerEvents="none"
      className="h-[180px] overflow-hidden rounded-3xl bg-surface-muted"
    >
      <AppMapView
        className="flex-1"
        dragPan={false}
        touchZoom={false}
        touchRotate={false}
        touchPitch={false}
        compass={false}
      >
        {hasLine ? (
          <AppMapCamera bounds={computeBounds(points, 0.0005)} padding={PADDING} />
        ) : (
          <AppMapCamera centerCoordinate={start} zoomLevel={15} />
        )}
        {hasLine ? (
          <AnimatedRoutePolyline
            coordinates={points}
            strokeColor={routeColor}
            strokeWidth={4}
            paused={routePaused}
          />
        ) : null}
        <AppMapMarker key="preview-pickup" coordinate={start} title="Pickup">
          <PickupMarker />
        </AppMapMarker>
        {hasLine ? (
          <AppMapMarker key="preview-drop" coordinate={end} title="Drop">
            <DropMarker />
          </AppMapMarker>
        ) : null}
      </AppMapView>
    </AppView>
  );
}

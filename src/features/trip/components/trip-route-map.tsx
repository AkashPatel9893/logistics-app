import { useEffect, useRef } from 'react';

import { AnimatedView, useAppSafeAreaInsets } from '@/components/layout';
import {
  AnimatedRoutePolyline,
  AppMapCamera,
  type AppMapCameraRef,
  AppMapMarker,
  AppMapView,
  type CalloutPlacement,
  Defs,
  DROP_PIN_COLOR,
  LinearGradient,
  MapPin,
  PICKUP_PIN_COLOR,
  Rect,
  Stop,
  StopPin,
  Svg,
} from '@/components/media';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { useWindowDimensions } from '@/services/native/native';
import { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from '@/theme/motion';
import { useThemeColor } from '@/theme/use-theme-color';
import { computeBounds, type GeoBounds, type GeoPoint } from '@/utils/geo';

function pickCalloutPlacement(
  point: GeoPoint,
  allPoints: GeoPoint[],
  bounds?: GeoBounds,
): CalloutPlacement {
  const others = allPoints.filter(
    (p) => p.latitude !== point.latitude || p.longitude !== point.longitude,
  );
  const avgLat = others.length
    ? others.reduce((sum, p) => sum + p.latitude, 0) / others.length
    : point.latitude;
  const avgLng = others.length
    ? others.reduce((sum, p) => sum + p.longitude, 0) / others.length
    : point.longitude;

  let vertical: 'top' | 'bottom' = point.latitude >= avgLat ? 'top' : 'bottom';
  let horizontal: 'left' | 'right' = point.longitude <= avgLng ? 'left' : 'right';

  if (bounds) {
    const [west, south, east, north] = bounds;
    const spanLat = Math.max(north - south, 1e-5);
    const spanLng = Math.max(east - west, 1e-5);
    const relY = (point.latitude - south) / spanLat;
    const relX = (point.longitude - west) / spanLng;

    if (relY > 0.78) vertical = 'bottom';
    else if (relY < 0.22) vertical = 'top';

    if (relX < 0.28) horizontal = 'right';
    else if (relX > 0.72) horizontal = 'left';
  }

  return `${vertical}-${horizontal}`;
}

export interface TripRouteMapProps {
  pickup: GeoPoint | null;
  drop: GeoPoint | null;
  midStops: GeoPoint[];
  roadRoute?: GeoPoint[] | null;
  pickupLabel: string;
  dropLabel: string;
  stopCount: number;
  bottomInset?: number;
  sheetPosition?: SharedValue<number>;
  onBack: () => void;
  onEditLocations: () => void;
  onAddStop?: () => void;
}

export function TripRouteMap({
  pickup,
  drop,
  midStops,
  roadRoute,
  pickupLabel,
  dropLabel,
  stopCount,
  bottomInset = 0,
  sheetPosition,
  onBack,
  onEditLocations,
  onAddStop,
}: TripRouteMapProps) {
  const insets = useAppSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const brandColor = useThemeColor('brand');
  const surfaceColor = useThemeColor('surface');
  const cameraRef = useRef<AppMapCameraRef>(null);
  const topOffset = Math.max(insets.top, 12) + 8;
  const topScrimHeight = topOffset + 76;

  const anchorPoints = [pickup, ...midStops, drop].filter((p): p is GeoPoint => p !== null);
  const hasRoadRoute = Boolean(roadRoute && roadRoute.length > anchorPoints.length);
  const linePoints =
    roadRoute && roadRoute.length >= 2 ? roadRoute : anchorPoints.length >= 2 ? anchorPoints : null;
  const boundsPoints = linePoints ? [...anchorPoints, ...linePoints] : anchorPoints;
  const bounds = boundsPoints.length >= 2 ? computeBounds(boundsPoints, 0.0022) : undefined;
  const padding = { top: topOffset + 76, bottom: bottomInset + 28, left: 64, right: 64 };

  const fitRef = useRef({ bounds, padding });
  useEffect(() => {
    fitRef.current = { bounds, padding };
  });

  const handleFitRoute = () => {
    const latest = fitRef.current;
    if (!latest.bounds) return;
    cameraRef.current
      ?.setStop({ bounds: latest.bounds, padding: latest.padding, duration: 280 })
      .catch(() => {});
  };

  useEffect(() => {
    if (!bounds || bottomInset >= windowHeight * 0.72) return;
    const timer = setTimeout(() => {
      const latest = fitRef.current;
      if (!latest.bounds) return;
      cameraRef.current
        ?.setStop({ bounds: latest.bounds, padding: latest.padding, duration: 280 })
        .catch(() => {});
    }, 80);
    return () => clearTimeout(timer);
  }, [bottomInset, bounds, windowHeight]);

  const fadeStart = windowHeight * 0.68;
  const fadeEnd = windowHeight * 0.78;
  const recenterStyle = useAnimatedStyle(() => {
    const pos = sheetPosition ? sheetPosition.get() : bottomInset;
    return {
      bottom: Math.min(pos, fadeEnd) + 14,
      opacity: interpolate(pos, [fadeStart, fadeEnd], [1, 0], Extrapolation.CLAMP),
    };
  });

  return (
    <AppView className="min-h-[220px] w-full flex-1 overflow-hidden bg-surface-muted">
      {bounds ? (
        <AppMapView className="flex-1">
          <AppMapCamera ref={cameraRef} bounds={bounds} padding={padding} />
          {linePoints ? (
            <AnimatedRoutePolyline
              key={`route-${hasRoadRoute ? 'road' : 'fallback'}-${linePoints.length}`}
              coordinates={linePoints}
              strokeColor={brandColor}
              strokeWidth={4}
              animated={hasRoadRoute}
            />
          ) : null}
          {pickup ? (
            <AppMapMarker
              key={`pickup-${pickCalloutPlacement(pickup, anchorPoints, bounds)}`}
              coordinate={pickup}
              zIndex={3}
            >
              <MapPin
                color={PICKUP_PIN_COLOR}
                arrow="up"
                label="Pickup"
                placement={pickCalloutPlacement(pickup, anchorPoints, bounds)}
              />
            </AppMapMarker>
          ) : null}
          {midStops.map((point, index) => {
            const placement = pickCalloutPlacement(point, anchorPoints, bounds);
            return (
              <AppMapMarker key={`stop-${index}-${placement}`} coordinate={point} zIndex={4}>
                <StopPin number={index + 1} color={brandColor} placement={placement} />
              </AppMapMarker>
            );
          })}
          {drop ? (
            <AppMapMarker
              key={`drop-${pickCalloutPlacement(drop, anchorPoints, bounds)}`}
              coordinate={drop}
              zIndex={3}
            >
              <MapPin
                color={DROP_PIN_COLOR}
                arrow="down"
                label="Drop"
                placement={pickCalloutPlacement(drop, anchorPoints, bounds)}
              />
            </AppMapMarker>
          ) : null}
        </AppMapView>
      ) : null}

      <AppView
        pointerEvents="none"
        style={{ height: topScrimHeight }}
        className="absolute inset-x-0 top-0 z-[5]"
      >
        <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id="mapTopScrim" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={surfaceColor} stopOpacity={0.72} />
              <Stop offset="42%" stopColor={surfaceColor} stopOpacity={0.42} />
              <Stop offset="76%" stopColor={surfaceColor} stopOpacity={0.18} />
              <Stop offset="100%" stopColor={surfaceColor} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={100} height={100} fill="url(#mapTopScrim)" />
        </Svg>
      </AppView>

      <AppView
        row
        pointerEvents="box-none"
        style={{ top: topOffset }}
        className="absolute inset-x-4 z-10 items-center gap-2"
      >
        <AppPressable
          onPress={onBack}
          pressScale={0.92}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="size-11 items-center justify-center rounded-full border border-black/5 bg-surface shadow-search"
        >
          <Icon name="chevron.left" size={20} tone="foreground" />
        </AppPressable>

        <AppView className="flex-1 items-center" pointerEvents="box-none">
          <AppView
            row
            className="max-w-full items-center rounded-full border border-black/5 bg-surface pl-5 pr-2 py-1.5 shadow-search"
          >
            <AppPressable
              onPress={onEditLocations}
              pressScale={0.985}
              accessibilityRole="button"
              accessibilityLabel={`Route from ${pickupLabel} to ${dropLabel}. Tap to edit locations.`}
              className="shrink items-center pr-3.5"
            >
              <AppView row className="items-center gap-1.5">
                <AppView className="size-2 rounded-full bg-brand" />
                <AppText numberOfLines={1} className="shrink text-[11.5px] font-medium text-muted">
                  {pickupLabel || 'Pickup'}
                </AppText>
                {stopCount > 0 ? (
                  <AppView className="rounded-full bg-brand-soft px-1.5 py-0.5">
                    <AppText className="text-[10px] font-bold text-brand-strong">
                      +{stopCount} stop{stopCount > 1 ? 's' : ''}
                    </AppText>
                  </AppView>
                ) : null}
              </AppView>
              <AppText numberOfLines={1} className="mt-0.5 text-[13px] font-bold text-foreground">
                {dropLabel || 'Drop'}
              </AppText>
            </AppPressable>

            {onAddStop ? (
              <>
                <AppView className="mr-2 h-6 w-[1px] bg-divider" />
                <AppPressable
                  onPress={onAddStop}
                  pressScale={0.9}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel="Add stop"
                  className="size-8 items-center justify-center rounded-full bg-brand-soft"
                >
                  <Icon name="plus" size={15} tone="brand" weight="bold" />
                </AppPressable>
              </>
            ) : null}
          </AppView>
        </AppView>

        <AppView className="size-11" pointerEvents="none" />
      </AppView>

      {bounds ? (
        <AnimatedView style={recenterStyle} className="absolute right-4 z-10">
          <AppPressable
            onPress={handleFitRoute}
            pressScale={0.92}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Recenter route"
            className="size-11 items-center justify-center rounded-full border border-black/5 bg-surface shadow-search"
          >
            <Icon name="scope" size={20} tone="foreground" />
          </AppPressable>
        </AnimatedView>
      ) : null}
    </AppView>
  );
}

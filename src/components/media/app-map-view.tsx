import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
  type Ref,
} from 'react';
import type { View } from 'react-native';
import MapView, { Polyline, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import { useUniwind, withUniwind } from 'uniwind';

import { DARK_MAP_STYLE, LIGHT_MAP_STYLE } from '@/theme';
import { cn } from '@/utils/cn';
import type { GeoBounds } from '@/utils/geo';
import type { StyleProp, ViewStyle } from '@/services/native/native';

import { AppView } from '@/components/ui/app-view';
import { PinTether, usePinTether, type MapTether } from './map-pin-tether';
import {
  AppMapCamera,
  AppMapMarker,
  AppMapPolyline,
  AppMapUserLocation,
  DEFAULT_PADDING,
  isMapLayer,
  renderMarker,
  type AppMapCameraProps,
  type AppMapCameraRef,
  type AppMapCoordinate,
  type AppMapMarkerProps,
  type AppMapPolylineProps,
  type AppMapViewRef,
  type CameraPadding,
} from './app-map-primitives';

export {
  AppMapCamera,
  AppMapMarker,
  AppMapPolyline,
  AppMapUserLocation,
  asMapLayer,
  type AppMapCameraProps,
  type AppMapCameraRef,
  type AppMapCoordinate,
  type AppMapMarkerProps,
  type AppMapPolylineProps,
  type AppMapViewRef,
  type CameraPadding,
  type MapTether,
} from './app-map-primitives';

const StyledMapView = withUniwind(MapView, { style: { fromClassName: 'className' } });

/** While zooming, a centre shift under this share of the screen is drift, not a pan. */
const ZOOM_HOLD_SHIFT = 0.015;
/** Without a zoom change, a shift under this share of the screen counts as not moving. */
const STILL_SHIFT = 0.003;

const zoomFromDelta = (lngDelta: number) => Math.log2(360 / Math.max(lngDelta, 1e-6));
const deltaFromZoom = (zoom: number) => 360 / 2 ** zoom;

function boundsCorners([west, south, east, north]: GeoBounds): AppMapCoordinate[] {
  return [
    { latitude: south, longitude: west },
    { latitude: north, longitude: east },
  ];
}

function boundsRegion([west, south, east, north]: GeoBounds): Region {
  return {
    latitude: (south + north) / 2,
    longitude: (west + east) / 2,
    latitudeDelta: Math.max((north - south) * 1.4, 0.004),
    longitudeDelta: Math.max((east - west) * 1.4, 0.004),
  };
}

function toEdgePadding(padding?: CameraPadding) {
  return {
    top: padding?.top ?? DEFAULT_PADDING,
    right: padding?.right ?? DEFAULT_PADDING,
    bottom: padding?.bottom ?? DEFAULT_PADDING,
    left: padding?.left ?? DEFAULT_PADDING,
  };
}

function parseMapChildren(children: ReactNode) {
  const markers: { key: string; props: AppMapMarkerProps }[] = [];
  const polylines: { key: string; props: AppMapPolylineProps }[] = [];
  let camera: AppMapCameraProps | undefined;
  let cameraRef: Ref<AppMapCameraRef> | undefined;
  let cameraKey = '';
  let userLocation = false;
  const layers: ReactNode[] = [];
  const overlay: ReactNode[] = [];

  React.Children.forEach(children, (child, idx) => {
    if (!React.isValidElement(child)) {
      if (child) overlay.push(child);
      return;
    }
    if (child.type === AppMapMarker) {
      markers.push({
        key: child.key != null ? String(child.key) : `marker-${idx}`,
        props: child.props as AppMapMarkerProps,
      });
    } else if (child.type === AppMapPolyline) {
      polylines.push({
        key: child.key != null ? String(child.key) : `polyline-${idx}`,
        props: child.props as AppMapPolylineProps,
      });
    } else if (child.type === AppMapCamera) {
      camera = child.props as AppMapCameraProps;
      cameraRef = (child.props as { ref?: Ref<AppMapCameraRef> }).ref;
      cameraKey = child.key != null ? String(child.key) : '';
    } else if (child.type === AppMapUserLocation) {
      userLocation = true;
    } else if (isMapLayer(child.type)) {
      layers.push(child);
    } else {
      overlay.push(child);
    }
  });

  return { markers, polylines, camera, cameraRef, cameraKey, userLocation, layers, overlay };
}

export interface AppMapViewProps extends ComponentPropsWithoutRef<typeof View> {
  className?: string;
  style?: StyleProp<ViewStyle>;
  compass?: boolean;
  dragPan?: boolean;
  touchZoom?: boolean;
  touchRotate?: boolean;
  touchPitch?: boolean;
  onMapLoaded?: () => void;
  onDidFinishLoadingMap?: () => void;
  onRegionDidChange?: (event: { nativeEvent: { center: [number, number]; zoom: number } }) => void;
  contentInset?: { top: number; bottom: number; left?: number; right?: number };
  onMoveStart?: () => void;
  onUserGesture?: () => void;
  tether?: MapTether | null;
  /**
   * Pinch and double-tap zoom around the map's centre (the camera target) instead of the
   * fingers, so the coordinate under a centre pin never shifts while zooming.
   */
  zoomAroundCenter?: boolean;
  onMapClick?: (event: { coordinates: AppMapCoordinate }) => void;
  /** A tap on one of the map's own places (a shop, mall, station), with its name. */
  onPlaceTap?: (place: { name: string; placeId: string; coordinates: AppMapCoordinate }) => void;
  children?: ReactNode;
}

export const AppMapView = forwardRef<AppMapViewRef, AppMapViewProps>(function AppMapView(
  {
    className,
    style,
    compass = true,
    dragPan = true,
    touchZoom = true,
    touchRotate = true,
    touchPitch = true,
    onMapLoaded,
    onDidFinishLoadingMap,
    onRegionDidChange,
    onMoveStart,
    onUserGesture,
    tether,
    contentInset,
    zoomAroundCenter = false,
    onMapClick,
    onPlaceTap,
    children,
    ...viewProps
  },
  ref,
) {
  const { theme } = useUniwind();
  const mapRef = useRef<MapView>(null);
  const readyRef = useRef(false);
  const parsed = parseMapChildren(children);

  const bounds = parsed.camera?.bounds ?? parsed.camera?.initialViewState?.bounds;
  const padding = parsed.camera?.padding ?? parsed.camera?.initialViewState?.padding;
  const boundsKey = bounds ? bounds.map((n) => n.toFixed(3)).join(',') : '';

  const fit = (target: GeoBounds, pad?: CameraPadding, animated = true) => {
    // Flat and north-up first, in case a follow view left the camera tilted or turned.
    mapRef.current?.animateCamera({ heading: 0, pitch: 0 }, { duration: 0 });
    mapRef.current?.fitToCoordinates(boundsCorners(target), {
      edgePadding: toEdgePadding(pad),
      animated,
    });
  };

  const paddingKey = JSON.stringify(padding ?? null);
  useEffect(() => {
    if (!bounds || !readyRef.current) return;
    fit(bounds, padding, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundsKey, paddingKey, parsed.cameraKey]);

  const handleReady = () => {
    readyRef.current = true;
    if (bounds) fit(bounds, padding, false);
    onMapLoaded?.();
    onDidFinishLoadingMap?.();
  };

  const handleLayout = () => {
    if (readyRef.current && bounds) fit(bounds, padding, false);
  };

  const initialCamera = parsed.camera;
  const [initialRegion] = useState<Region | undefined>(() => {
    if (bounds) return boundsRegion(bounds);
    const center = initialCamera?.centerCoordinate
      ? [initialCamera.centerCoordinate.longitude, initialCamera.centerCoordinate.latitude]
      : initialCamera?.initialViewState?.center;
    if (!center) return undefined;
    const zoom = initialCamera?.zoomLevel ?? initialCamera?.initialViewState?.zoom ?? 14;
    const delta = deltaFromZoom(zoom);
    return {
      latitude: center[1],
      longitude: center[0],
      latitudeDelta: delta,
      longitudeDelta: delta,
    };
  });

  const createCameraController = (): AppMapCameraRef => ({
    setCameraPosition: async (config) => {
      if (!config?.coordinates) return;
      // Leave zoom, heading and tilt out unless given, so the camera keeps the current ones.
      mapRef.current?.animateCamera(
        {
          center: config.coordinates,
          ...(config.zoom === undefined ? {} : { zoom: config.zoom }),
          ...(config.heading === undefined ? {} : { heading: config.heading }),
          ...(config.pitch === undefined ? {} : { pitch: config.pitch }),
        },
        { duration: config.duration ?? 300 },
      );
    },
    setStop: async ({ bounds: target, padding: pad }) => fit(target, pad, true),
    easeTo: async ({ center, zoom, duration }) => {
      mapRef.current?.animateCamera(
        { center: { latitude: center[1], longitude: center[0] }, zoom: zoom ?? 15 },
        { duration: duration ?? 500 },
      );
    },
  });
  useImperativeHandle(ref, createCameraController);
  useImperativeHandle(parsed.cameraRef, createCameraController);

  const { tetherRef, trackPan, finishPan } = usePinTether(Boolean(tether), onMoveStart);

  const padTop = contentInset?.top ?? 0;
  const padLeft = contentInset?.left ?? 0;
  const padRight = contentInset?.right ?? 0;
  const padBottom = contentInset?.bottom ?? 0;
  // With zoomAroundCenter, a zoom must not count as moving the map: no "moving" state, and the
  // centre reported afterwards is exactly the one before (the map reports a hair of drift, which
  // would otherwise look like a new spot and start a new address lookup).
  const restRegionRef = useRef<Region | null>(null);
  const hasPannedRef = useRef(false);
  const isZoomOnly = (region: Region) => {
    const rest = restRegionRef.current;
    if (!zoomAroundCenter || !rest || hasPannedRef.current) return false;
    const shift = Math.max(
      Math.abs(region.latitude - rest.latitude) / rest.latitudeDelta,
      Math.abs(region.longitude - rest.longitude) / rest.longitudeDelta,
    );
    const zoomed = Math.abs(region.longitudeDelta / rest.longitudeDelta - 1) > 0.01;
    return shift < (zoomed ? ZOOM_HOLD_SHIFT : STILL_SHIFT);
  };
  const handleRegionChange = (region: Region) => {
    if (isZoomOnly(region)) return;
    hasPannedRef.current = true;
    trackPan(region);
  };
  const handleRegionComplete = (incoming: Region) => {
    const rest = restRegionRef.current;
    const region =
      rest && isZoomOnly(incoming)
        ? { ...incoming, latitude: rest.latitude, longitude: rest.longitude }
        : incoming;
    hasPannedRef.current = false;
    restRegionRef.current = region;
    finishPan(region);
    onRegionDidChange?.({
      nativeEvent: {
        center: [region.longitude, region.latitude],
        zoom: zoomFromDelta(region.longitudeDelta),
      },
    });
  };

  return (
    <AppView
      className={cn('overflow-hidden', className)}
      style={style}
      onLayout={handleLayout}
      onTouchStart={onUserGesture}
      {...viewProps}
    >
      <StyledMapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        customMapStyle={theme === 'dark' ? DARK_MAP_STYLE : LIGHT_MAP_STYLE}
        userInterfaceStyle={theme === 'dark' ? 'dark' : 'light'}
        initialRegion={initialRegion}
        showsUserLocation={parsed.userLocation}
        showsMyLocationButton={false}
        showsCompass={compass}
        showsScale={false}
        showsBuildings
        showsIndoors
        showsIndoorLevelPicker={false}
        toolbarEnabled={false}
        scrollEnabled={dragPan}
        zoomEnabled={touchZoom}
        // Pinch and double-tap zoom around the screen centre instead of the fingers.
        scrollDuringRotateOrZoomEnabled={!zoomAroundCenter}
        rotateEnabled={touchRotate}
        pitchEnabled={touchPitch}
        onMapReady={handleReady}
        onRegionChange={handleRegionChange}
        onRegionChangeComplete={handleRegionComplete}
        onPress={
          onMapClick
            ? (event: { nativeEvent: { coordinate: AppMapCoordinate } }) =>
                onMapClick({ coordinates: event.nativeEvent.coordinate })
            : undefined
        }
        onPoiClick={
          onPlaceTap
            ? (event: {
                nativeEvent: { name: string; placeId: string; coordinate: AppMapCoordinate };
              }) =>
                onPlaceTap({
                  // Google puts the place's name over its address lines; keep the first line.
                  name: event.nativeEvent.name.split('\n')[0],
                  placeId: event.nativeEvent.placeId,
                  coordinates: event.nativeEvent.coordinate,
                })
            : undefined
        }
        className="absolute inset-0"
        mapPadding={
          contentInset
            ? { top: padTop, bottom: padBottom, left: padLeft, right: padRight }
            : undefined
        }
      >
        {tether ? <PinTether ref={tetherRef} tether={tether} /> : null}
        {parsed.polylines.map(({ key, props: line }) => (
          <Polyline
            key={key}
            coordinates={line.coordinates}
            strokeColor={line.strokeColor}
            strokeWidth={line.strokeWidth}
            lineCap="round"
            lineJoin="round"
            lineDashPattern={line.dashed ? [8, 8] : undefined}
          />
        ))}
        {parsed.markers.map(({ key, props: marker }) => renderMarker(key, marker))}
        {parsed.layers}
      </StyledMapView>

      {parsed.overlay.length > 0 ? (
        <AppView pointerEvents="box-none" className="absolute inset-0">
          {parsed.overlay}
        </AppView>
      ) : null}
    </AppView>
  );
});

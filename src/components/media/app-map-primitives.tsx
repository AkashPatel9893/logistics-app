import { forwardRef, type ReactElement, type ReactNode } from 'react';
import { Marker } from 'react-native-maps';

import type { GeoBounds } from '@/utils/geo';

import type { MapCoordinate, MapTether } from './map-pin-tether';

export type { MapTether };
export type AppMapCoordinate = MapCoordinate;

export interface CameraPadding {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

export interface AppMapCameraRef {
  setCameraPosition: (config?: {
    coordinates?: AppMapCoordinate;
    zoom?: number;
    /** Compass direction the top of the map faces, in degrees (0 = north). */
    heading?: number;
    /** Camera tilt in degrees (0 = straight down). */
    pitch?: number;
    duration?: number;
  }) => Promise<void>;
  setStop: (options: {
    bounds: GeoBounds;
    padding?: CameraPadding;
    duration?: number;
  }) => Promise<void>;
  easeTo: (options: {
    center: [number, number];
    zoom?: number;
    duration?: number;
    padding?: CameraPadding;
  }) => Promise<void>;
}

export type AppMapViewRef = AppMapCameraRef;

export const DEFAULT_PADDING = 40;

const ANCHORS = {
  center: { x: 0.5, y: 0.5 },
  bottom: { x: 0.5, y: 1 },
  top: { x: 0.5, y: 0 },
  left: { x: 0, y: 0.5 },
  right: { x: 1, y: 0.5 },
} as const;

export interface AppMapMarkerProps {
  coordinate: AppMapCoordinate;
  title?: string;
  snippet?: string;
  anchor?: 'center' | 'bottom' | 'top' | 'left' | 'right';
  tintColor?: string;
  systemImage?: string;
  rotation?: number;
  flat?: boolean;
  zIndex?: number;
  tracksViewChanges?: boolean;
  children?: ReactNode;
}

export function renderMarker(key: string, marker: AppMapMarkerProps): ReactElement {
  return (
    <Marker
      key={key}
      coordinate={marker.coordinate}
      title={marker.title}
      description={marker.snippet}
      pinColor={marker.tintColor}
      anchor={ANCHORS[marker.anchor ?? 'center']}
      rotation={marker.rotation}
      flat={marker.flat}
      zIndex={marker.zIndex}
      tracksViewChanges={marker.tracksViewChanges ?? false}
    >
      {marker.children}
    </Marker>
  );
}

/**
 * A map marker. Placed straight inside AppMapView, or rendered by a component marked with
 * `asMapLayer` (so it can update on its own without re-rendering the whole map).
 */
export function AppMapMarker(props: AppMapMarkerProps): ReactElement | null {
  return renderMarker('marker', props);
}

const MAP_LAYER = Symbol('appMapLayer');

export function asMapLayer<P>(component: (props: P) => ReactElement | null) {
  return Object.assign(component, { [MAP_LAYER]: true });
}

export function isMapLayer(type: unknown): boolean {
  return (
    typeof type === 'function' && (type as unknown as Record<symbol, unknown>)[MAP_LAYER] === true
  );
}

export interface AppMapPolylineProps {
  coordinates: AppMapCoordinate[];
  strokeColor: string;
  strokeWidth: number;
  dashed?: boolean;
}

export function AppMapPolyline(_props: AppMapPolylineProps): ReactElement | null {
  return null;
}

export interface AppMapCameraProps {
  centerCoordinate?: AppMapCoordinate;
  zoomLevel?: number;
  bounds?: GeoBounds;
  padding?: CameraPadding;
  initialViewState?: {
    center?: [number, number];
    zoom?: number;
    bounds?: GeoBounds;
    padding?: CameraPadding;
  };
}

export const AppMapCamera = forwardRef<AppMapCameraRef, AppMapCameraProps>(
  function AppMapCamera(_props, _ref) {
    return null;
  },
);

export function AppMapUserLocation(): ReactElement | null {
  return null;
}

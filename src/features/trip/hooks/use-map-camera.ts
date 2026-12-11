import { useRef, useState } from 'react';

import type { AppMapCameraRef } from '@/components/media';
import type { GeoPoint } from '@/utils/geo';

/** Street level: buildings and house numbers show, so it's clear exactly where the pin is. */
const FOCUS_ZOOM = 17.5;

export interface CameraPadding {
  top: number;
  bottom: number;
}

export function useMapCamera(initialCenter: GeoPoint, padding: CameraPadding) {
  const cameraRef = useRef<AppMapCameraRef>(null);
  const isReadyRef = useRef(false);
  const pendingRef = useRef<{ point: GeoPoint; duration: number; zoom?: number } | null>(null);
  const [center, setCenter] = useState<GeoPoint>(initialCenter);

  const easeTo = (point: GeoPoint, duration: number, zoom = FOCUS_ZOOM) => {
    cameraRef.current?.easeTo({
      center: [point.longitude, point.latitude],
      zoom,
      duration,
      padding,
    });
  };

  const animateTo = (point: GeoPoint, duration = 600, zoom?: number) => {
    setCenter(point);
    if (isReadyRef.current && cameraRef.current) {
      easeTo(point, duration, zoom);
    } else {
      pendingRef.current = { point, duration, zoom };
    }
  };

  const handleMapReady = () => {
    isReadyRef.current = true;
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (pending) easeTo(pending.point, pending.duration, pending.zoom);
  };

  return { cameraRef, center, setCenter, animateTo, handleMapReady, zoom: FOCUS_ZOOM };
}

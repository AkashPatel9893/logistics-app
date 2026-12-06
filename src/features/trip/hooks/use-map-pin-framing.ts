import { useEffect, useRef, useState } from 'react';

import { distanceKm, type GeoPoint } from '@/utils/geo';
import { useWindowDimensions } from '@/services/native/native';

import {
  getCurrentPosition,
  getLastKnownPosition,
  peekLastKnownPosition,
  reverseGeocodePlace,
} from '@/services/location/geocoding';
import type { ActivePickerMode } from '@/services/navigation/map-picker-route';
import { alertNotServiceable, isServiceable } from '@/services/location/serviceability';
import { framePath, useMapCamera } from './use-map-camera';
import { usePickerLocation } from './use-picker-location';
import type { PickerStep } from './use-select-location-map';

const DEFAULT_CENTER: GeoPoint = { latitude: 28.6139, longitude: 77.209 };
const PADDING_SETTLE_MS = 80;

interface UseMapPinFramingOptions {
  picker: ActivePickerMode;
  isPickup: boolean;
  stopKind: 'pickup' | 'drop' | 'stop';
  dropRegion: GeoPoint | null;
  step: PickerStep;
  sheetHeight: number;
  topInset: number;
  bottomInset: number;
  onAddressResolved: (point: GeoPoint) => void;
  onSaveLocation: (region: GeoPoint, place: { label: string; address: string }) => void;
  onPickupLocated?: () => void;
  /**
   * Frame the opened spot together with the blue dot once both are known. Off when the page
   * opened on the address list: a place chosen there is centred by the list's own handler.
   */
  frameOnOpen?: boolean;
}

export function useMapPinFraming({
  picker,
  isPickup,
  stopKind,
  dropRegion,
  step,
  sheetHeight,
  topInset,
  bottomInset,
  onAddressResolved,
  onSaveLocation,
  onPickupLocated,
  frameOnOpen = true,
}: UseMapPinFramingOptions) {
  const screen = useWindowDimensions();
  const initialRegion =
    (picker.mode !== 'pin' && picker.region) ||
    (isPickup && dropRegion) ||
    peekLastKnownPosition() ||
    DEFAULT_CENTER;

  const baseInset = { top: topInset + 80, bottom: sheetHeight + bottomInset + 24 };
  const [pinOffset, setPinOffset] = useState({ x: 0, y: 0 });
  const [isMoving, setIsMoving] = useState(false);

  const cameraPadding = {
    top: baseInset.top + Math.max(0, 2 * pinOffset.y),
    bottom: baseInset.bottom + Math.max(0, -2 * pinOffset.y),
    left: Math.max(0, 2 * pinOffset.x),
    right: Math.max(0, -2 * pinOffset.x),
  };

  const { cameraRef, center, setCenter, animateTo, handleMapReady, zoom } = useMapCamera(
    initialRegion,
    cameraPadding,
  );

  const userMovedRef = useRef(false);
  const [hasUserMoved, setHasUserMoved] = useState(false);
  const markUserMoved = () => {
    userMovedRef.current = true;
    setHasUserMoved(true);
  };
  const autoAnimateTo = (point: GeoPoint, duration?: number) => {
    if (!userMovedRef.current) animateTo(point, duration);
  };

  const location = usePickerLocation({ picker, animateTo: autoAnimateTo, onAddressResolved });
  const [userPoint, setUserPoint] = useState<GeoPoint | null>(peekLastKnownPosition);

  useEffect(() => {
    if (!location.hasPermission) return;
    let cancelled = false;
    getLastKnownPosition().then((point) => {
      if (!cancelled && point) setUserPoint((current) => current ?? point);
    });
    getCurrentPosition().then((point) => {
      if (!cancelled && point) setUserPoint(point);
    });
    return () => {
      cancelled = true;
    };
  }, [location.hasPermission]);

  const [pendingFrame, setPendingFrame] = useState<{
    pin: GeoPoint;
    zoom: number;
    duration: number;
  } | null>(null);

  const animateToRef = useRef(animateTo);
  useEffect(() => {
    animateToRef.current = animateTo;
  });

  // "Select on map" with no saved spot: put the pin exactly where the blue dot is, and keep
  // following better fixes until the user touches the map. One source for both, so a rough
  // first fix can't leave the pin 100+ m from the dot.
  const isPinMode = picker.mode === 'pin';
  const userLat = userPoint?.latitude;
  const userLng = userPoint?.longitude;
  useEffect(() => {
    if (!isPinMode || userLat === undefined || userLng === undefined) return;
    if (userMovedRef.current) return;
    setPinOffset({ x: 0, y: 0 });
    animateToRef.current({ latitude: userLat, longitude: userLng }, 450);
  }, [isPinMode, userLat, userLng]);

  useEffect(() => {
    if (!pendingFrame) return;
    const timer = setTimeout(() => {
      animateToRef.current(pendingFrame.pin, pendingFrame.duration, pendingFrame.zoom);
      setPendingFrame(null);
    }, PADDING_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [pendingFrame]);

  const frameLine = (pin: GeoPoint, from: GeoPoint | null, duration: number) => {
    const metres = from ? distanceKm(from, pin) * 1000 : 0;
    if (!from || metres <= 15 || metres > 20_000) {
      setPinOffset({ x: 0, y: 0 });
      animateTo(pin, duration);
      return;
    }
    const frame = framePath(pin, from, {
      width: screen.width,
      height: screen.height - baseInset.top - baseInset.bottom,
    });
    setPinOffset(frame.pinOffset);
    setPendingFrame({ pin, zoom: frame.zoom, duration });
  };

  const frameLineRef = useRef(frameLine);
  useEffect(() => {
    frameLineRef.current = frameLine;
  });

  const hasFramedRef = useRef(false);
  const openedAt = picker.mode !== 'pin' ? (picker.region ?? null) : null;
  const openedAtLat = openedAt?.latitude;
  const openedAtLng = openedAt?.longitude;

  useEffect(() => {
    if (
      !frameOnOpen ||
      hasFramedRef.current ||
      openedAtLat === undefined ||
      openedAtLng === undefined ||
      !userPoint ||
      sheetHeight === 0 ||
      location.hasPermission === null
    ) {
      return;
    }
    hasFramedRef.current = true;
    if (userMovedRef.current) return;
    frameLineRef.current({ latitude: openedAtLat, longitude: openedAtLng }, userPoint, 500);
  }, [frameOnOpen, openedAtLat, openedAtLng, userPoint, sheetHeight, location.hasPermission]);

  const handleUseCurrentLocation = async () => {
    const position = await location.locateUser();
    if (!position) return;
    setPinOffset({ x: 0, y: 0 });
    animateTo(position, 500);
    if (!isPickup) {
      setUserPoint(position);
      return;
    }
    if (!(await isServiceable(position))) {
      alertNotServiceable(stopKind);
      return;
    }
    onSaveLocation(position, await reverseGeocodePlace(position, 'Current location'));
    onPickupLocated?.();
  };

  const handleSearchSelect = async (point: GeoPoint, place: { label: string; address: string }) => {
    if (!(await isServiceable(point))) {
      alertNotServiceable(stopKind);
      return;
    }
    frameLine(point, userPoint, 500);
    if (step === 'details' && picker.mode !== 'edit') onSaveLocation(point, place);
  };

  return {
    initialRegion,
    zoom,
    center,
    setCenter,
    isMoving,
    setIsMoving,
    pinOffset,
    cameraPadding,
    userPoint,
    frameLine,
    cameraRef,
    handleMapReady,
    markUserMoved,
    hasUserMoved,
    location,
    handleSearchSelect,
    handleUseCurrentLocation,
  };
}

import { useEffect, useRef, useState } from 'react';

import type { GeoPoint } from '@/utils/geo';

import {
  getCurrentPosition,
  getLastKnownPosition,
  peekLastKnownPosition,
  reverseGeocodePlace,
} from '@/services/location/geocoding';
import type { ActivePickerMode } from '@/services/navigation/map-picker-route';
import { alertNotServiceable, isServiceable } from '@/services/location/serviceability';
import { useMapCamera } from './use-map-camera';
import { usePickerLocation } from './use-picker-location';
import type { PickerStep } from './use-select-location-map';

const DEFAULT_CENTER: GeoPoint = { latitude: 28.6139, longitude: 77.209 };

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
   * Focus the opened spot once known. Off when the page opened on the address list:
   * a place chosen there is centered by the list's own handler.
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
  const initialRegion =
    (picker.mode !== 'pin' && picker.region) ||
    (isPickup && dropRegion) ||
    peekLastKnownPosition() ||
    DEFAULT_CENTER;

  // Search bar ends at topInset + 56 and the pin + callout extend ~78px above the tip, so reserving
  // topInset + 132 keeps the full pin assembly visually centered between the bar and bottom sheet.
  const cameraPadding = { top: topInset + 132, bottom: sheetHeight + bottomInset + 24 };
  const [isMoving, setIsMoving] = useState(false);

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
    animateToRef.current({ latitude: userLat, longitude: userLng }, 450);
  }, [isPinMode, userLat, userLng]);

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
      sheetHeight === 0
    ) {
      return;
    }
    hasFramedRef.current = true;
    if (userMovedRef.current) return;
    animateToRef.current({ latitude: openedAtLat, longitude: openedAtLng }, 500);
  }, [frameOnOpen, openedAtLat, openedAtLng, sheetHeight]);

  const centerOn = (pin: GeoPoint, duration = 500) => {
    animateTo(pin, duration);
  };

  const handleUseCurrentLocation = async () => {
    const position = await location.locateUser();
    if (!position) return;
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
    animateTo(point, 500);
    if (step === 'details' && picker.mode !== 'edit') onSaveLocation(point, place);
  };

  return {
    initialRegion,
    zoom,
    center,
    setCenter,
    isMoving,
    setIsMoving,
    cameraPadding,
    userPoint,
    centerOn,
    cameraRef,
    handleMapReady,
    markUserMoved,
    hasUserMoved,
    location,
    handleSearchSelect,
    handleUseCurrentLocation,
  };
}

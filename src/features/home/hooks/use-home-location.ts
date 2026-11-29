import { useEffect, useRef, useState } from 'react';

import { getCurrentPosition, reverseGeocodePlace } from '@/features/trip/geocoding';
import { hasLocationAccess, requestLocationAccess } from '@/features/trip/location-access';
import { useOnAppForeground } from '@/hooks/use-app-state';
import { useTripStore } from '@/stores';

type PickupRegion = ReturnType<typeof useTripStore.getState>['draft']['pickupRegion'];

let hasAskedForLocationOnHome = false;
// The saved pickup is replaced with the current location once per cold launch.
let hasRefreshedPickupThisLaunch = false;
// When locating fails, the pickup it failed to replace. The pickup counts as
// "location unavailable" until a locate succeeds or the user picks another one.
let failedPickup: { region: PickupRegion } | null = null;

export function hasAskedHomeLocation(): boolean {
  return hasAskedForLocationOnHome;
}

function isUnavailableFor(region: PickupRegion): boolean {
  // An empty pickup (e.g. the stale one cleared when booking started) stays unavailable too.
  return failedPickup !== null && (failedPickup.region === region || region == null);
}

export function useHomeLocation() {
  const pickupLabel = useTripStore((s) => s.draft.pickupLabel);
  const pickupAddress = useTripStore((s) => s.draft.pickupAddress);
  const pickupRegion = useTripStore((s) => s.draft.pickupRegion);
  const [isLocating, setIsLocating] = useState(false);
  const [refreshCount, setRefreshCount] = useState(0);
  const [, setFailureTick] = useState(0);
  const inFlightRef = useRef(false);
  const unmountedRef = useRef(false);

  const refreshLocation = () => setRefreshCount((count) => count + 1);
  useOnAppForeground(refreshLocation);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  useEffect(() => {
    const regionAtStart = useTripStore.getState().draft.pickupRegion;
    const isLaunchRefresh = !hasRefreshedPickupThisLaunch;
    const replaceSaved = isLaunchRefresh || isUnavailableFor(regionAtStart);
    if ((pickupLabel && !replaceSaved) || inFlightRef.current) return;

    hasRefreshedPickupThisLaunch = true;
    inFlightRef.current = true;
    const userChangedPickup = () => useTripStore.getState().draft.pickupRegion !== regionAtStart;
    const markUnavailable = () => {
      if (userChangedPickup()) return;
      failedPickup = { region: regionAtStart };
      if (!unmountedRef.current) setFailureTick((tick) => tick + 1);
    };

    (async () => {
      setIsLocating(true);
      try {
        let granted = await hasLocationAccess();
        if (!granted && !hasAskedForLocationOnHome) {
          hasAskedForLocationOnHome = true;
          granted = (await requestLocationAccess()) === 'granted';
        }
        if (!granted) return markUnavailable();

        const pos = await getCurrentPosition().catch(() => null);
        if (!pos) return markUnavailable();

        const place = await reverseGeocodePlace(pos, 'Current location');
        // Skip if the user picked a pickup themselves while we were locating.
        if (userChangedPickup()) return;
        if (!replaceSaved && useTripStore.getState().draft.pickupLabel) return;

        failedPickup = null;
        useTripStore.getState().setPickup(place.label, pos, place.address);
      } catch {
        markUnavailable();
      } finally {
        inFlightRef.current = false;
        if (!unmountedRef.current) setIsLocating(false);
      }
    })();
  }, [pickupLabel, refreshCount]);

  return {
    pickupLabel,
    pickupAddress,
    isLocating,
    isLocationUnavailable: !isLocating && isUnavailableFor(pickupRegion),
    refreshLocation,
  };
}

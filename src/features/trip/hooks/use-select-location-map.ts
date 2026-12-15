import { useRef, useState } from 'react';

import { useAppSafeAreaInsets } from '@/components/layout';
import { distanceKm, type GeoPoint } from '@/utils/geo';
import { goBack, useLocalSearchParams, useRouter } from '@/services/navigation';
import { draftStops, useTripStore, type StopDetails, type TripDraft } from '@/store';

import { reverseGeocodePlace } from '@/services/location/geocoding';
import {
  parseMapPickerParams,
  type ActivePickerMode,
} from '@/services/navigation/map-picker-route';
import { alertNotServiceable, isServiceable } from '@/services/location/serviceability';

export const PINNED_FALLBACK_LABEL = 'Pinned location';

const SAME_POINT_TOLERANCE_KM = 0.02;

export type PickerStep = 'search' | 'pin' | 'details';

export interface SlotState {
  label: string;
  address: string;
  details: StopDetails | null;
}

export function toLocalPhone(phone: string | null | undefined): string | undefined {
  return phone?.replace(/\D/g, '').slice(-10);
}

export function readSlot(
  draft: TripDraft,
  isPickup: boolean,
  stopIndex: number | undefined,
): SlotState {
  if (stopIndex !== undefined) {
    const stop = draftStops(draft)[stopIndex];
    return {
      label: stop?.label ?? '',
      address: stop?.address ?? '',
      details: stop?.details ?? null,
    };
  }
  return isPickup
    ? { label: draft.pickupLabel, address: draft.pickupAddress, details: draft.pickupDetails }
    : { label: draft.dropLabel, address: draft.dropAddress, details: draft.dropDetails };
}

export function useSelectLocationMap() {
  const router = useRouter();
  const insets = useAppSafeAreaInsets();
  const opened = parseMapPickerParams(useLocalSearchParams());
  // Opened on the address list: the list is a sheet on this page. Choosing a place (or "on map")
  // turns this page into the confirm (or pin) picker in place, without opening another screen.
  const startedInSearch = opened.mode === 'search';
  const [picked, setPicked] = useState<{ region: GeoPoint; addressId?: string } | null>(null);
  const picker: ActivePickerMode =
    opened.mode !== 'search'
      ? opened
      : picked
        ? {
            mode: 'confirm',
            kind: opened.kind,
            addressId: picked.addressId,
            region: picked.region,
            stopIndex: opened.stopIndex,
            returnTo: opened.returnTo,
          }
        : { mode: 'pin', stopIndex: opened.stopIndex };
  const kind: 'pickup' | 'drop' =
    opened.mode === 'confirm' || opened.mode === 'search' ? opened.kind : 'drop';
  const isPickup = kind === 'pickup';
  const stopIndex = opened.mode !== 'edit' ? opened.stopIndex : undefined;
  const returnTo =
    opened.mode === 'confirm' || opened.mode === 'search' ? opened.returnTo : undefined;
  const stopKind: 'pickup' | 'drop' | 'stop' =
    stopIndex !== undefined ? 'stop' : isPickup ? 'pickup' : 'drop';

  const draft = useTripStore((s) => s.draft);
  const slot = readSlot(draft, isPickup, stopIndex);

  const hasNothingToConfirm = picker.mode === 'confirm' && !picker.region;
  const [step, setStep] = useState<PickerStep>(
    startedInSearch ? 'search' : picker.mode === 'pin' || hasNothingToConfirm ? 'pin' : 'details',
  );
  const [sheetHeight, setSheetHeight] = useState(0);
  const [isConfirming, setIsConfirming] = useState(false);

  const initialCommitted = picker.mode !== 'pin' ? (picker.region ?? null) : null;
  const committedRegionRef = useRef<GeoPoint | null>(initialCommitted);
  const [committedRegion, setCommittedRegion] = useState<GeoPoint | null>(initialCommitted);

  const isRegionCommitted = (region: GeoPoint) =>
    committedRegionRef.current !== null &&
    distanceKm(committedRegionRef.current, region) < SAME_POINT_TOLERANCE_KM;

  const markRegionCommitted = (region: GeoPoint) => {
    committedRegionRef.current = region;
    setCommittedRegion(region);
  };

  const isAtCommittedRegion = (region: GeoPoint) =>
    committedRegion !== null && distanceKm(committedRegion, region) < SAME_POINT_TOLERANCE_KM;

  const saveLocation = (region: GeoPoint, place: { label: string; address: string }) => {
    const trip = useTripStore.getState();
    if (stopIndex !== undefined) {
      trip.setStopLocation(stopIndex, place.label, region, place.address);
    } else if (isPickup) {
      trip.setPickup(place.label, region, place.address);
    } else {
      trip.setDrop(place.label, region, place.address);
    }
    markRegionCommitted(region);
  };

  const confirmPin = async (region: GeoPoint): Promise<boolean> => {
    if (isConfirming) return false;
    setIsConfirming(true);
    try {
      if (!(await isServiceable(region))) {
        alertNotServiceable(stopKind);
        return false;
      }
      saveLocation(region, await reverseGeocodePlace(region, PINNED_FALLBACK_LABEL));
      setStep('details');
      return true;
    } finally {
      setIsConfirming(false);
    }
  };

  /** A place chosen from the list sheet (already in the draft): commit it and show its details. */
  const pick = (region: GeoPoint, addressId?: string) => {
    markRegionCommitted(region);
    setPicked({ region, addressId });
    setStep('details');
  };

  /** The list sheet closed ("On map", or dragged down): place the pin by moving the map. */
  const showPin = () => {
    setPicked(null);
    setStep('pin');
  };

  /** Back: from the pin or details step to the list when the page opened on it, else leave. */
  const back = () => {
    if (startedInSearch && step !== 'search') {
      setPicked(null);
      setStep('search');
      return;
    }
    goBack(router);
  };

  return {
    insets,
    picker,
    startedInSearch,
    returnTo,
    pick,
    showPin,
    kind,
    isPickup,
    stopIndex,
    stopKind,
    draft,
    slot,
    step,
    sheetHeight,
    setSheetHeight,
    isConfirming,
    isRegionCommitted,
    isAtCommittedRegion,
    committedRegion,
    markRegionCommitted,
    saveLocation,
    confirmPin,
    goBack: back,
  };
}

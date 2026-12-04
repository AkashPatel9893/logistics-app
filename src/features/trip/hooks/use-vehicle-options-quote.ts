import { useEffect, useState } from 'react';

import type { RideQuoteOption } from '@/lib/api/models';
import { useAppRules, useRideQuote } from '@/queries';
import { useAuthStore, useTripStore } from '@/stores';

const isTataAce = (option: RideQuoteOption) =>
  option.vehicleCode === 'TATA_ACE' || /tata\s*ace/i.test(option.name);

const hasDriversNearby = (option: RideQuoteOption) => option.etaMinutes != null;

/**
 * The CMS pick (Tata Ace when it names none) is recommended only while a driver is near enough to
 * take it. Otherwise the badge moves to the first vehicle that can be booked now, so the booking
 * doesn't open on a vehicle that says "No drivers nearby". With no drivers at all, keep the CMS pick.
 */
function withRecommendation(options: readonly RideQuoteOption[]): RideQuoteOption[] {
  const cmsPick = options.find((o) => o.isRecommended) ?? options.find(isTataAce);
  const pick =
    cmsPick && hasDriversNearby(cmsPick) ? cmsPick : (options.find(hasDriversNearby) ?? cmsPick);
  return options.map((option) => ({ ...option, isRecommended: option === pick }));
}

export function useVehicleOptionsQuote() {
  const draft = useTripStore((s) => s.draft);
  const user = useAuthStore((s) => s.user);
  const maxDrops = useAppRules().maxOrderStops - 1;
  const midRegions = draft.midStops.flatMap((stop) => (stop.region ? [stop.region] : []));
  const quote = useRideQuote({
    pickup: draft.pickupRegion,
    drop: draft.dropRegion,
    via: midRegions,
    couponCode: draft.couponCode,
    priority: draft.priority,
  });

  useEffect(() => {
    // Priority is chosen fresh for every booking.
    if (useTripStore.getState().draft.priority) useTripStore.getState().setPriority(false);
  }, []);

  const [arrivalVehicleId] = useState(draft.selectedVehicleId);
  // The vehicle picked on Home leads (it stays selected), then the recommended one, then the ones a
  // driver can take now ahead of "No drivers nearby".
  const options = withRecommendation(quote.data?.options ?? []).sort(
    (a, b) =>
      Number(b.vehicleId === arrivalVehicleId) - Number(a.vehicleId === arrivalVehicleId) ||
      Number(b.isRecommended) - Number(a.isRecommended) ||
      Number(hasDriversNearby(b)) - Number(hasDriversNearby(a)),
  );
  const selected =
    options.find((o) => o.vehicleId === draft.selectedVehicleId) ?? options[0] ?? null;

  const fallbackSender = user ? { name: user.name ?? '', phone: user.phone ?? '' } : null;

  const swapLocations = () => {
    const trip = useTripStore.getState();
    if (!trip.draft.pickupDetails && fallbackSender) {
      trip.setPickupDetails({
        contactName: fallbackSender.name,
        contactPhone: fallbackSender.phone,
        houseNumber: '',
      });
    }
    trip.swapPickupAndDrop();
  };

  const selectVehicle = (vehicleId: string) => {
    const trip = useTripStore.getState();
    trip.setSelectedVehicle(vehicleId);
    const option = options.find((o) => o.vehicleId === vehicleId);
    if (trip.draft.priority && option && !option.priority.available && !option.priority.active) {
      trip.setPriority(false);
    }
  };

  const setPriority = (priority: boolean) => useTripStore.getState().setPriority(priority);

  const availabilityLabel =
    quote.data?.distanceKm != null ? `${quote.data.distanceKm.toFixed(1)} km trip` : '';

  return {
    draft,
    arrivalVehicleId,
    maxDrops,
    quote,
    options,
    selected,
    fallbackSender,
    availabilityLabel,
    swapLocations,
    selectVehicle,
    setPriority,
  };
}

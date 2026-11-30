import { useEffect, useState } from 'react';

import type { RideQuoteOption } from '@/lib/api/models';
import { useAppRules, useRideQuote } from '@/queries';
import { useAuthStore, useTripStore } from '@/stores';

const isTataAce = (option: RideQuoteOption) =>
  option.vehicleCode === 'TATA_ACE' || /tata\s*ace/i.test(option.name);

/** When the CMS recommends no vehicle, Tata Ace is the recommended one. */
function withRecommendedFallback(options: readonly RideQuoteOption[]): RideQuoteOption[] {
  if (options.some((option) => option.isRecommended)) return [...options];
  return options.map((option) => (isTataAce(option) ? { ...option, isRecommended: true } : option));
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
  // The recommended vehicle leads, then the one picked before this screen.
  const options = withRecommendedFallback(quote.data?.options ?? []).sort(
    (a, b) =>
      Number(b.isRecommended) - Number(a.isRecommended) ||
      Number(b.vehicleId === arrivalVehicleId) - Number(a.vehicleId === arrivalVehicleId),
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
    quote.data?.distanceKm != null
      ? `${quote.data.distanceKm.toFixed(1)} km · ${options.length} available`
      : `${options.length} available`;

  return {
    draft,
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

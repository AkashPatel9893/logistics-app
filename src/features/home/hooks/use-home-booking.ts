import type { DisplayAddress } from '@/features/trip/hooks/use-address-search';
import type { OfferBanner, VehicleType } from '@/lib/api/models';
import { useRouter } from '@/lib/navigation';
import { useTripStore } from '@/stores';

export interface UseHomeBookingOptions {
  /** Current location couldn't be found, so the saved pickup may be stale. */
  isPickupUnavailable?: boolean;
}

export function useHomeBooking({ isPickupUnavailable = false }: UseHomeBookingOptions = {}) {
  const router = useRouter();

  // Start a fresh draft. While location is unavailable, drop the stale saved
  // pickup so the booking flow makes the user choose one.
  const startDraft = () => {
    const trip = useTripStore.getState();
    trip.resetDraft(false);
    if (isPickupUnavailable) trip.setPickup('', null);
    return trip;
  };

  const startBooking = (vehicleId?: string) => {
    const trip = startDraft();
    if (vehicleId) trip.setSelectedVehicle(vehicleId);
    router.push('/location-select');
  };

  const selectRecentDrop = (drop: DisplayAddress) => {
    const trip = startDraft();
    trip.setDrop(drop.name, drop.location, drop.address);
    // Booked here before: reuse the receiver and go straight to choosing a vehicle (they can
    // still change it there). Without a known pickup or receiver, fill them in first.
    const { draft } = useTripStore.getState();
    if (drop.contactName && drop.contactPhone && draft.pickupRegion) {
      trip.setDropDetails({
        contactName: drop.contactName,
        contactPhone: drop.contactPhone,
        houseNumber: '',
      });
      router.push('/trip-confirmation');
      return;
    }
    router.push('/location-select');
  };

  const selectVehicle = (vehicle: VehicleType) => {
    startBooking(vehicle.id);
  };

  const openPickupSelector = () => {
    router.push({
      pathname: '/location-select',
      params: { target: 'pickup', from: 'home' },
    });
  };

  const selectOfferBanner = (banner: OfferBanner) => {
    if (banner.couponCode) {
      const trip = startDraft();
      trip.setCouponCode(banner.couponCode);
      router.push('/location-select');
    } else {
      router.push('/offers');
    }
  };

  return {
    startBooking,
    selectRecentDrop,
    selectVehicle,
    openPickupSelector,
    selectOfferBanner,
  };
}

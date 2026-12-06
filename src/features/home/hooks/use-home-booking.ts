import type { DisplayAddress } from '@/features/trip';
import type { OfferBanner, VehicleType } from '@/types/api-models';
import { useRouter } from '@/services/navigation';
import { useTripStore } from '@/store';
import { locationSearchHref } from '@/services/navigation/map-picker-route';

export interface UseHomeBookingOptions {
  isPickupUnavailable?: boolean;
}

export function useHomeBooking({ isPickupUnavailable = false }: UseHomeBookingOptions = {}) {
  const router = useRouter();

  const startDraft = () => {
    const trip = useTripStore.getState();
    trip.resetDraft(false);
    if (isPickupUnavailable) trip.setPickup('', null);
    return trip;
  };

  const startBooking = (vehicleId?: string) => {
    const trip = startDraft();
    if (vehicleId) trip.setSelectedVehicle(vehicleId);
    router.push(locationSearchHref());
  };

  const selectRecentDrop = (drop: DisplayAddress) => {
    const trip = startDraft();
    trip.setDrop(drop.name, drop.location, drop.address);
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
    router.push(locationSearchHref());
  };

  const selectVehicle = (vehicle: VehicleType) => {
    startBooking(vehicle.id);
  };

  const openPickupSelector = () => {
    router.push(locationSearchHref({ kind: 'pickup', returnTo: 'home' }));
  };

  const selectOfferBanner = (banner: OfferBanner) => {
    if (banner.couponCode) {
      const trip = startDraft();
      trip.setCouponCode(banner.couponCode);
      router.push(locationSearchHref());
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

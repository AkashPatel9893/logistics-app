import type { DisplayAddress } from '@/features/trip';
import type { OfferBanner, VehicleType } from '@/types/api-models';
import type { Href } from 'expo-router';

import { useRouter } from '@/services/navigation';
import { openInAppBrowser } from '@/services/navigation/browser';
import { useTripStore } from '@/store';
import { locationSearchHref } from '@/services/navigation/map-picker-route';

import { bannerTarget } from '../banner-link';

export interface UseHomeBookingOptions {
  isPickupUnavailable?: boolean;
}

export function useHomeBooking({ isPickupUnavailable = false }: UseHomeBookingOptions = {}) {
  const router = useRouter();

  const startDraft = () => {
    const trip = useTripStore.getState();
    const existingCoupon = trip.draft.couponCode;
    trip.resetDraft(false);
    if (existingCoupon) trip.setCouponCode(existingCoupon);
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
    const target = bannerTarget(banner.deepLink);
    if (target) {
      if (banner.couponCode) useTripStore.getState().setCouponCode(banner.couponCode);
      if (target.kind === 'web') void openInAppBrowser(target.url);
      else router.push(target.path as Href);
      return;
    }
    if (banner.couponCode) {
      const trip = startDraft();
      trip.setCouponCode(banner.couponCode);
      router.push(locationSearchHref());
      return;
    }
    router.push('/offers');
  };

  return {
    startBooking,
    selectRecentDrop,
    selectVehicle,
    openPickupSelector,
    selectOfferBanner,
  };
}

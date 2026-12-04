import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';

import { catalogApi, type QuoteInput } from '@/lib/api/catalog';
import type { GeoPoint } from '@/lib/geo';

import { queryKeys } from './keys';

const STATIC_CONTENT_STALE_MS = 1000 * 60 * 60;
const QUOTE_STALE_MS = 5 * 60_000;

export function useAppRules() {
  const query = useQuery({
    queryKey: queryKeys.appRules,
    queryFn: ({ signal }) => catalogApi.getRules(signal),
    staleTime: STATIC_CONTENT_STALE_MS,
  });
  return query.data ?? { maxOrderStops: 4, otpLength: 6 };
}

export function useVehicleCatalog() {
  return useQuery({
    queryKey: queryKeys.vehicles,
    queryFn: ({ signal }) => catalogApi.getVehicles(signal),
    staleTime: STATIC_CONTENT_STALE_MS,
  });
}

export function useOfferBanners() {
  return useQuery({
    queryKey: queryKeys.offerBanners,
    queryFn: ({ signal }) => catalogApi.getOfferBanners(signal),
    staleTime: STATIC_CONTENT_STALE_MS,
  });
}

export function useRideQuote(input: QuoteInput) {
  return useQuery({
    queryKey: queryKeys.quote(input),
    queryFn: ({ signal }) => catalogApi.getQuote(input, signal),
    placeholderData: keepPreviousData,
    staleTime: QUOTE_STALE_MS,
  });
}

/**
 * How soon each vehicle type could reach the pickup, for Home's vehicle list. Rounded to about
 * 100 m so small GPS drift doesn't refetch; refreshed every 30 s while Home is open.
 */
export function useNearbyEtas(pickup: GeoPoint | null) {
  const lat = pickup ? Math.round(pickup.latitude * 1000) / 1000 : null;
  const lng = pickup ? Math.round(pickup.longitude * 1000) / 1000 : null;
  return useQuery({
    queryKey: queryKeys.nearbyEtas(lat, lng),
    queryFn: ({ signal }) => catalogApi.getNearbyEtas({ latitude: lat!, longitude: lng! }, signal),
    enabled: lat !== null && lng !== null,
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
}

export function useCoupons() {
  return useQuery({
    queryKey: queryKeys.coupons,
    queryFn: ({ signal }) => catalogApi.listCoupons(signal),
  });
}

export function useValidateCoupon() {
  return useMutation({ mutationFn: (code: string) => catalogApi.validateCoupon(code) });
}

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { useTranslation } from '@/lib/i18n';
import { catalogApi, type QuoteInput } from '@/services/api/catalog';
import type { GeoPoint, NearbyVehicleSummary, RideQuote, VehicleCatalog } from '@/types/api-models';
import { ApiError } from '@/utils/error';

const STATIC_CONTENT_STALE_MS = 1000 * 60 * 60;
const QUOTE_STALE_MS = 5 * 60_000;
const NEARBY_STALE_MS = 30_000;
const COUPONS_STALE_MS = 60_000;

function roundCoord(value: number): number {
  return Number(value.toFixed(3));
}

export function useAppRules() {
  const { language } = useTranslation();
  const query = useQuery({
    queryKey: queryKeys.appRules(language),
    queryFn: ({ signal }) => catalogApi.getRules(language, signal),
    staleTime: STATIC_CONTENT_STALE_MS,
  });
  return query.data ?? { maxOrderStops: 4, otpLength: 6, quoteTtlSeconds: 300 };
}

export function useOfferBanners() {
  return useQuery({
    queryKey: queryKeys.offerBanners,
    queryFn: ({ signal }) => catalogApi.getOfferBanners(signal),
    staleTime: STATIC_CONTENT_STALE_MS,
  });
}

export function useNearbyVehicles(location: GeoPoint | null | undefined) {
  const lat = location ? roundCoord(location.latitude) : null;
  const lng = location ? roundCoord(location.longitude) : null;
  return useQuery({
    queryKey: queryKeys.nearbyVehicles(lat ?? 0, lng ?? 0),
    queryFn: ({ signal }) => catalogApi.getNearbyVehicles(lat!, lng!, signal),
    enabled: lat !== null && lng !== null,
    staleTime: NEARBY_STALE_MS,
  });
}

export function useRideQuote(input: QuoteInput, options?: { vehicleId?: string | null }) {
  const queryClient = useQueryClient();
  const appRules = useAppRules();
  const vehicleId = options?.vehicleId ?? null;
  const staleTime = Math.max(
    30_000,
    Math.min(QUOTE_STALE_MS, Math.max(30, appRules.quoteTtlSeconds - 30) * 1000),
  );

  const catalog = queryClient.getQueryData<VehicleCatalog>(queryKeys.vehicles);
  const cachedVehicles = catalog ? [...catalog.featured, ...catalog.standard] : undefined;

  const baseKey = queryKeys.quote(input);
  const queryKey = vehicleId ? ([...baseKey, 'vehicle', vehicleId] as const) : baseKey;

  const parentQuote = vehicleId ? queryClient.getQueryData<RideQuote>(baseKey) : undefined;
  const parentOption = vehicleId
    ? parentQuote?.options.find((o) => o.vehicleId === vehicleId)
    : undefined;
  const parentState = vehicleId ? queryClient.getQueryState(baseKey) : undefined;

  return useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      try {
        if (vehicleId) {
          const cachedVehicle = cachedVehicles?.find((v) => v.id === vehicleId) ?? null;
          const pickup = input.pickup;
          const nearbyList = pickup
            ? queryClient.getQueryData<NearbyVehicleSummary[]>(
                queryKeys.nearbyVehicles(roundCoord(pickup.latitude), roundCoord(pickup.longitude)),
              )
            : undefined;
          const cachedNearby =
            nearbyList !== undefined
              ? (nearbyList.find((n) => n.vehicleTypeId === vehicleId) ?? null)
              : undefined;
          return await catalogApi.quoteVehicle(vehicleId, input, signal, {
            vehicle: cachedVehicle,
            nearby: cachedNearby,
          });
        }
        return await catalogApi.getQuote(input, signal, cachedVehicles);
      } catch (error) {
        if (error instanceof ApiError && error.code === 'CUSTOMER_BOOKING_BLOCKED') {
          void queryClient.invalidateQueries({ queryKey: queryKeys.me });
        }
        throw error;
      }
    },
    initialData:
      vehicleId && parentQuote && parentOption
        ? {
            distanceKm: parentQuote.distanceKm,
            billableDistanceKm: parentQuote.billableDistanceKm ?? null,
            couponCode: parentQuote.couponCode,
            options: [parentOption],
          }
        : undefined,
    initialDataUpdatedAt: vehicleId && parentOption ? parentState?.dataUpdatedAt : undefined,
    placeholderData: keepPreviousData,
    staleTime,
  });
}

export function useCoupons() {
  return useQuery({
    queryKey: queryKeys.coupons,
    queryFn: ({ signal }) => catalogApi.listCoupons(signal),
    staleTime: COUPONS_STALE_MS,
  });
}

export function useValidateCoupon() {
  return useMutation({
    mutationFn: (input: string | { code: string; priceQuoteId?: string | null }) =>
      catalogApi.validateCoupon(input),
  });
}

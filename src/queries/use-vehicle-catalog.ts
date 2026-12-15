import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { catalogApi } from '@/services/api/catalog';

const CATALOG_STALE_MS = 1000 * 60 * 60;

/**
 * The vehicle catalog (names, pictures, capacities). Shared by Home, trip booking and orders, so it
 * lives below the features: orders must not import from trip (trip already imports orders).
 */
export function useVehicleCatalog() {
  return useQuery({
    queryKey: queryKeys.vehicles,
    queryFn: ({ signal }) => catalogApi.getVehicles(signal),
    staleTime: CATALOG_STALE_MS,
  });
}

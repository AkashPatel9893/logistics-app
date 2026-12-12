import { useQuery } from '@tanstack/react-query';

import { directionsApi } from '@/services/api/directions';
import type { GeoPoint } from '@/types/api-models';

import { queryKeys } from '@/constants/query-keys';

/** A road route between points, cached per `id`. Shared by trip booking and order tracking. */
export function useRoadRoute(
  id: string,
  from: GeoPoint | null,
  to: GeoPoint | null,
  via: GeoPoint[] = [],
) {
  return useQuery({
    queryKey: queryKeys.roadRoute(id),
    queryFn: ({ signal }) => directionsApi.getRoadRoute(from!, to!, via, signal),
    enabled: Boolean(from && to),
    staleTime: Infinity,
    retry: 1,
  });
}

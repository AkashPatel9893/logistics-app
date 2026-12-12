import { useState } from 'react';

import { usePlaceSearch } from '@/features/trip/api/use-address-queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { MIN_PLACE_QUERY_LENGTH } from '@/services/api/places';
import { resolvePlaceCoordinates } from '@/services/location/geocoding';
import { Alert, Keyboard } from '@/services/native/native';
import type { GeoPoint } from '@/utils/geo';

const MAX_QUERY_LENGTH = 120;
const SEARCH_DEBOUNCE_MS = 650;
const MAX_RESULTS = 5;

export function useMapPlaceSearch(
  near: GeoPoint,
  onSelect: (point: GeoPoint, place: { label: string; address: string }) => void,
) {
  const [query, setQuery] = useState('');
  const [isResolving, setIsResolving] = useState(false);

  const trimmed = query.trim().slice(0, MAX_QUERY_LENGTH);
  const debouncedQuery = useDebouncedValue(trimmed, SEARCH_DEBOUNCE_MS);
  const places = usePlaceSearch(debouncedQuery, near);
  const results = (places.data ?? []).slice(0, MAX_RESULTS);
  const isOpen = trimmed.length >= MIN_PLACE_QUERY_LENGTH;
  const isSearching = isOpen && (trimmed !== debouncedQuery || places.isFetching);
  const showEmpty = isOpen && !isSearching && results.length === 0;

  const handlePick = async (place: NonNullable<typeof places.data>[number]) => {
    if (isResolving) return;
    setIsResolving(true);
    try {
      const point = await resolvePlaceCoordinates(place);
      if (!point) {
        Alert.alert(
          'Location not found',
          `We couldn't find "${place.name}" on the map. Try a nearby landmark.`,
        );
        return;
      }
      Keyboard.dismiss();
      setQuery('');
      onSelect(point, { label: place.name, address: place.address });
    } finally {
      setIsResolving(false);
    }
  };

  return {
    query,
    setQuery,
    trimmed,
    results,
    isOpen,
    isSearching,
    isResolving,
    showEmpty,
    handlePick,
  };
}

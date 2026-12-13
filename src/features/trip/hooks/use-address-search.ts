import { useEffect, useState } from 'react';

import { useDebouncedValue } from '@/hooks/use-debounced-value';
import type { GeoPoint, SavedAddress } from '@/types/api-models';
import { usePlaceSearch, useSavedAddresses } from '@/features/trip/api/use-address-queries';

import { MIN_PLACE_QUERY_LENGTH } from '@/services/api/places';
import { searchAddress, type GeocodedSearchResult } from '@/services/location/geocoding';
import { loadLocalRecentAddresses, type DisplayAddress } from '../recent-addresses';

export {
  clearLocalRecentAddresses,
  INITIAL_RECENT_ADDRESSES,
  loadLocalRecentAddresses,
  saveLocalRecentAddress,
  updateLocalRecentFavorite,
  useRecentDrops,
  type DisplayAddress,
} from '../recent-addresses';

const LIVE_SEARCH_MIN_LENGTH = MIN_PLACE_QUERY_LENGTH;
const LIVE_SEARCH_MAX_LENGTH = 120;
const LIVE_SEARCH_DEBOUNCE_MS = 650;

function fromSaved(address: SavedAddress): DisplayAddress {
  return {
    id: address.id,
    name: address.name,
    address: address.address,
    iconType: address.label,
    isFavorite: address.isFavorite,
    location: address.location,
    isSaved: true,
    street: address.address,
    contactName: address.contact?.name ?? null,
    contactPhone: address.contact?.phone ?? null,
  };
}

function mergeSavedAndRecent(
  localRecents: DisplayAddress[],
  savedDisplays: DisplayAddress[],
): DisplayAddress[] {
  const merged: DisplayAddress[] = [];
  const seenNames = new Set<string>();

  for (const recent of localRecents) {
    const key = recent.name.toLowerCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);

    const serverMatch = savedDisplays.find(
      (s) =>
        s.name.toLowerCase() === key || s.address.toLowerCase() === recent.address.toLowerCase(),
    );
    if (serverMatch) {
      merged.push({
        ...recent,
        id: serverMatch.id,
        isSaved: true,
        street: serverMatch.street,
        isFavorite: serverMatch.isFavorite,
      });
    } else {
      merged.push({ ...recent, isSaved: false, isFavorite: false });
    }
  }

  for (const saved of savedDisplays) {
    const key = saved.name.toLowerCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);
    merged.push(saved);
  }

  return merged;
}

function useGeocodedResult(query: string, enabled: boolean) {
  const [result, setResult] = useState<{ query: string; value: GeocodedSearchResult | null }>();

  useEffect(() => {
    if (!enabled || query.length < LIVE_SEARCH_MIN_LENGTH) return;
    let cancelled = false;
    searchAddress(query)
      .catch(() => null)
      .then((value) => {
        if (!cancelled) setResult({ query, value });
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, query]);

  const isCurrent = result?.query === query;
  return {
    result: enabled && isCurrent ? result.value : null,
    isSearching: enabled && query.length >= LIVE_SEARCH_MIN_LENGTH && !isCurrent,
  };
}

export function useAddressSearch(
  query: string,
  filterSavedOnly = false,
  near: GeoPoint | null = null,
) {
  const trimmedQuery = query.trim().slice(0, LIVE_SEARCH_MAX_LENGTH);
  const debouncedQuery = useDebouncedValue(trimmedQuery, LIVE_SEARCH_DEBOUNCE_MS);
  const { data: addresses = [], isLoading: isLoadingAddresses } = useSavedAddresses();
  const places = usePlaceSearch(filterSavedOnly ? '' : debouncedQuery, near);
  const shouldFallbackGeocode =
    !filterSavedOnly &&
    debouncedQuery.length >= LIVE_SEARCH_MIN_LENGTH &&
    !places.isFetching &&
    (places.data?.length ?? 0) === 0;
  const geocoded = useGeocodedResult(debouncedQuery, shouldFallbackGeocode);

  const allItems = mergeSavedAndRecent(loadLocalRecentAddresses(), addresses.map(fromSaved));
  const baseList = filterSavedOnly ? allItems.filter((a) => a.isSaved || a.isFavorite) : allItems;

  // Under 3 characters the query is ignored: the saved / recent list shows unfiltered.
  const activeQuery = trimmedQuery.length >= LIVE_SEARCH_MIN_LENGTH ? trimmedQuery : '';
  const lowerQuery = activeQuery.toLowerCase();
  const matched = activeQuery
    ? baseList.filter(
        (a) =>
          a.name.toLowerCase().includes(lowerQuery) ||
          a.address.toLowerCase().includes(lowerQuery) ||
          Boolean(a.contactName && a.contactName.toLowerCase().includes(lowerQuery)),
      )
    : baseList;

  const results: DisplayAddress[] = [...matched];
  const seenInResults = new Set(results.map((r) => r.name.toLowerCase()));

  if (activeQuery && !filterSavedOnly) {
    const providerPlaces = places.data ?? [];
    const savedDisplays = addresses.map(fromSaved);
    const listedIds = new Set(results.map((r) => r.id));
    for (const place of providerPlaces) {
      const key = place.name.toLowerCase();
      if (seenInResults.has(key)) continue;
      seenInResults.add(key);
      // A place already saved (e.g. hearted from this list) shows as saved, so the heart fills.
      // Name only: a saved place's stored address can equal a nearby result's, which would hide it.
      const savedMatch = savedDisplays.find((saved) => saved.name.toLowerCase() === key);
      if (savedMatch) {
        if (!listedIds.has(savedMatch.id)) {
          listedIds.add(savedMatch.id);
          results.push({
            ...savedMatch,
            iconType: 'search',
            location: savedMatch.location ?? place.location,
          });
        }
        continue;
      }
      results.push({
        id: place.id,
        name: place.name,
        address: place.address,
        iconType: 'search',
        isFavorite: false,
        location: place.location,
        isSaved: false,
        contactName: null,
      });
    }

    const live = providerPlaces.length === 0 ? geocoded.result : null;
    if (live && !seenInResults.has(live.name.toLowerCase())) {
      results.unshift({
        id: `live:${live.name}`,
        name: live.name,
        address: live.address,
        iconType: 'search',
        isFavorite: false,
        location: live.region,
        isSaved: false,
        contactName: null,
      });
    }
  }

  const isSearching = trimmedQuery !== debouncedQuery || places.isFetching || geocoded.isSearching;

  return {
    trimmedQuery,
    results,
    isLoading: isLoadingAddresses,
    isSearching: activeQuery.length > 0 && isSearching,
    showNoResults:
      trimmedQuery.length >= LIVE_SEARCH_MIN_LENGTH && !isSearching && results.length === 0,
  };
}

/**
 * Saved places first, then recent searches, each with a map point. Used for the list shown
 * under an empty search field.
 */
export function useSavedAndRecentPlaces(limit = 12): {
  saved: DisplayAddress[];
  recent: DisplayAddress[];
} {
  const { data: addresses = [] } = useSavedAddresses();
  const all = mergeSavedAndRecent(loadLocalRecentAddresses(), addresses.map(fromSaved)).filter(
    (place) => place.location,
  );
  const saved = all.filter((place) => place.isSaved || place.isFavorite);
  const recent = all.filter((place) => !place.isSaved && !place.isFavorite);
  return {
    saved: saved.slice(0, limit),
    recent: recent.slice(0, Math.max(0, limit - saved.length)),
  };
}

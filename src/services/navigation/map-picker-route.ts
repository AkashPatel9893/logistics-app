import type { GeoPoint } from '@/utils/geo';
import type { Href } from '@/services/navigation';

export type MapPickerMode =
  | { mode: 'pin'; stopIndex?: number }
  | {
      mode: 'search';
      kind: 'pickup' | 'drop';
      stopIndex?: number;
      returnTo?: 'home' | 'add-stops';
    }
  | {
      mode: 'confirm';
      kind: 'pickup' | 'drop';
      addressId?: string;
      region?: GeoPoint | null;
      stopIndex?: number;
      returnTo?: 'home' | 'add-stops';
      noMap?: boolean;
    }
  | { mode: 'edit'; addressId: string; name: string; address: string; region?: GeoPoint | null };

/** The picker a map page is running: the list sheet ('search') turns into one of these. */
export type ActivePickerMode = Exclude<MapPickerMode, { mode: 'search' }>;

export interface MapPickerParams {
  target?: 'confirm' | 'edit' | 'search';
  addressKind?: 'pickup';
  addressId?: string;
  stopIndex?: string;
  returnHome?: '1';
  returnTo?: 'home' | 'add-stops';
  noMap?: '1';
  editName?: string;
  editAddress?: string;
  lat?: string;
  lng?: string;
  [key: string]: string | undefined;
}

function regionParams(region: GeoPoint | null | undefined) {
  return region ? { lat: String(region.latitude), lng: String(region.longitude) } : {};
}

export function mapPickerHref(options: MapPickerMode): Href {
  const stopParams =
    options.mode !== 'edit' && options.stopIndex !== undefined
      ? { stopIndex: String(options.stopIndex) }
      : {};
  if (options.mode === 'pin') return { pathname: '/select-location-map', params: stopParams };
  if (options.mode === 'search') {
    const searchParams: MapPickerParams = {
      target: 'search',
      ...(options.kind === 'pickup' ? { addressKind: 'pickup' } : {}),
      ...(options.returnTo ? { returnTo: options.returnTo } : {}),
      ...stopParams,
    };
    return { pathname: '/select-location-map', params: searchParams };
  }

  const params: MapPickerParams =
    options.mode === 'confirm'
      ? {
          target: 'confirm',
          ...(options.kind === 'pickup' ? { addressKind: 'pickup' } : {}),
          ...(options.addressId ? { addressId: options.addressId } : {}),
          ...(options.returnTo ? { returnTo: options.returnTo } : {}),
          ...(options.noMap ? { noMap: '1' as const } : {}),
          ...stopParams,
          ...regionParams(options.region),
        }
      : {
          target: 'edit',
          addressId: options.addressId,
          editName: options.name,
          editAddress: options.address,
          ...regionParams(options.region),
        };

  return { pathname: '/select-location-map', params };
}

type RawSearchParams = Record<string, string | string[] | undefined>;

function toMapPickerParams(raw: RawSearchParams): MapPickerParams {
  return Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  ) as MapPickerParams;
}

export function parseMapPickerParams(raw: RawSearchParams): MapPickerMode {
  const params = toMapPickerParams(raw);
  const region =
    params.lat && params.lng
      ? { latitude: Number(params.lat), longitude: Number(params.lng) }
      : null;

  const stopIndex = params.stopIndex !== undefined ? Number(params.stopIndex) : undefined;

  if (params.target === 'edit' && params.addressId) {
    return {
      mode: 'edit',
      addressId: params.addressId,
      name: params.editName ?? '',
      address: params.editAddress ?? '',
      region,
    };
  }
  if (params.target === 'search') {
    return {
      mode: 'search',
      kind: params.addressKind === 'pickup' ? 'pickup' : 'drop',
      stopIndex,
      returnTo:
        params.returnTo === 'home' || params.returnTo === 'add-stops' ? params.returnTo : undefined,
    };
  }
  if (params.target === 'confirm') {
    const returnTo =
      params.returnTo === 'home' || params.returnTo === 'add-stops'
        ? params.returnTo
        : params.returnHome === '1'
          ? 'home'
          : undefined;
    return {
      mode: 'confirm',
      kind: params.addressKind === 'pickup' ? 'pickup' : 'drop',
      addressId: params.addressId,
      region,
      stopIndex,
      returnTo,
      noMap: params.noMap === '1',
    };
  }
  return { mode: 'pin', stopIndex };
}

export interface LocationSearchOptions {
  kind: 'pickup' | 'drop';
  stopIndex?: number;
  returnTo?: 'home' | 'add-stops';
}

/**
 * Opens the address list as its own page (`/location-select`: search, saved places, "Set
 * location on map"). Picking a place opens the map page for the pin and details.
 */
export function locationSearchHref(options: Partial<LocationSearchOptions> = {}): Href {
  return {
    pathname: '/location-select',
    params: {
      ...(options.kind === 'pickup' ? { kind: 'pickup' } : {}),
      ...(options.stopIndex !== undefined ? { stopIndex: String(options.stopIndex) } : {}),
      ...(options.returnTo ? { returnTo: options.returnTo } : {}),
    },
  };
}

export function parseLocationSearchParams(raw: RawSearchParams): LocationSearchOptions {
  const params = toMapPickerParams(raw);
  return {
    kind: params.kind === 'pickup' ? 'pickup' : 'drop',
    stopIndex: params.stopIndex !== undefined ? Number(params.stopIndex) : undefined,
    returnTo:
      params.returnTo === 'home' || params.returnTo === 'add-stops' ? params.returnTo : undefined,
  };
}

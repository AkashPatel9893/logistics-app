import { fetch } from 'react-native-nitro-fetch';

import { env } from '@/constants/env';
import { reverseGeocodeWithTimeout } from '@/services/location/location';

import { getUser } from '@/services/auth/token-storage';
import { request } from './client';
import { APP_RESTRICTION_HEADERS } from './directions';
import type { AddressLabel, GeoPoint, Place, SavedAddress, SavedContact } from '@/types/api-models';

export interface SaveAddressInput {
  name: string;
  address: string;
  location: GeoPoint | null;
  customName?: string;
  label?: 'home' | 'shop' | 'work' | 'other';
  houseNumber?: string;
  isFavorite?: boolean;
  contact?: { name: string; phone: string; houseNumber?: string };
}

export interface UpdateAddressInput {
  name?: string;
  address?: string;
  label?: AddressLabel;
  houseNumber?: string;
  contactName?: string;
  contactPhone?: string;
  location?: GeoPoint | null;
}

type ContactType = 'PERSONAL' | 'RECEIVER' | 'SENDER' | 'EMERGENCY';

export interface CreateSavedContactInput {
  name: string;
  phone: string;
  contactType: ContactType;
  email?: string | null;
  isDefault?: boolean;
}

function toAddressLabel(label: string | null | undefined): AddressLabel {
  const value = label?.toLowerCase();
  if (value === 'home') return 'home';
  if (value === 'work' || value === 'shop') return 'work';
  return 'other';
}

function toBackendLabel(label: SaveAddressInput['label'] | AddressLabel | undefined): string {
  const value = label?.toLowerCase();
  if (value === 'home') return 'HOME';
  if (value === 'work' || value === 'shop') return 'WORK';
  return 'OTHER';
}

function displayLabelFor(label: AddressLabel): string | null {
  if (label === 'home') return 'Home';
  if (label === 'work') return 'Shop';
  return null;
}

function formatIndianPhone(phone: string | null | undefined): string | undefined {
  const trimmed = phone?.trim();
  if (!trimmed) return undefined;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 10) return undefined;
  return trimmed.startsWith('+') ? trimmed : `+91${digits.slice(-10)}`;
}

interface RawSavedAddress {
  id: string;
  label?: string | null;
  landmark?: string | null;
  address_line_1: string;
  address_line_2?: string | null;
  city?: string | null;
  is_favorite?: boolean | null;
  is_default?: boolean | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  contact_phone_e164?: string | null;
  updated_at?: string | null;
}

interface RawPlaceSuggestion {
  id: string;
  name: string;
  address: string;
}

interface RawPlaceDetail {
  id: string;
  name: string;
  address: string;
  latitude: number | string;
  longitude: number | string;
}

interface RawSavedContact {
  id: string;
  name: string;
  phone_e164: string;
  email?: string | null;
  contact_type?: string | null;
  is_default?: boolean;
}

function mapSavedAddress(res: RawSavedAddress, overrides?: Partial<SavedAddress>): SavedAddress {
  const mappedLabel = toAddressLabel(res.label);
  const landmark = res.landmark?.trim();
  const defaultName = landmark || displayLabelFor(mappedLabel) || res.address_line_1;
  const city = res.city?.trim();
  const hasCity = city ? res.address_line_1.toLowerCase().includes(city.toLowerCase()) : true;
  const lat = res.latitude != null ? Number(res.latitude) : Number.NaN;
  const lng = res.longitude != null ? Number(res.longitude) : Number.NaN;
  const phone = res.contact_phone_e164 ?? res.contact_phone ?? '';

  return {
    id: res.id,
    name: defaultName,
    address: hasCity ? res.address_line_1 : `${res.address_line_1}, ${city}`,
    label: mappedLabel,
    isFavorite: Boolean(res.is_favorite ?? res.is_default),
    location:
      Number.isFinite(lat) && Number.isFinite(lng) ? { latitude: lat, longitude: lng } : null,
    contact: res.contact_name
      ? {
          name: res.contact_name,
          phone,
          houseNumber: res.address_line_2 ?? '',
        }
      : null,
    lastUsedAt: res.updated_at ?? new Date().toISOString(),
    ...overrides,
  };
}

function mapSavedContact(raw: RawSavedContact): SavedContact {
  return {
    id: String(raw.id),
    name: raw.name,
    phone: raw.phone_e164,
    label: raw.contact_type ?? null,
    lastUsedAt: null,
  };
}

const GOOGLE_API_KEY = env.GOOGLE_MAPS_API_KEY;
const PLACES_AUTOCOMPLETE_URL = 'https://places.googleapis.com/v1/places:autocomplete';
const PLACES_DETAILS_URL = 'https://places.googleapis.com/v1/places';
const PLACES_TIMEOUT_MS = 12_000;
const MAX_PLACE_QUERY_LENGTH = 120;
const PLACE_ID_PATTERN = /^[A-Za-z0-9_-]{1,512}$/;

function createSessionToken(): string {
  return `s${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

let sessionToken = createSessionToken();
const newSessionToken = () => {
  sessionToken = createSessionToken();
};

/** Place search starts at 3 characters (spaces trimmed): 1–2 letters match too much and waste lookups. */
export const MIN_PLACE_QUERY_LENGTH = 3;

export const placesApi = {
  search: async (q: string, signal?: AbortSignal, near?: GeoPoint | null): Promise<Place[]> => {
    const trimmed = q.trim().slice(0, MAX_PLACE_QUERY_LENGTH);
    if (trimmed.length < MIN_PLACE_QUERY_LENGTH) return [];

    if (GOOGLE_API_KEY) {
      try {
        const res = await fetch(PLACES_AUTOCOMPLETE_URL, {
          method: 'POST',
          signal,
          timeoutMs: PLACES_TIMEOUT_MS,
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': GOOGLE_API_KEY,
            ...APP_RESTRICTION_HEADERS,
          },
          body: JSON.stringify({
            input: trimmed,
            sessionToken,
            includedRegionCodes: ['in'],
            ...(near
              ? {
                  locationBias: {
                    circle: {
                      center: { latitude: near.latitude, longitude: near.longitude },
                      radius: 50_000,
                    },
                  },
                }
              : {}),
          }),
        });
        if (res.ok) {
          const body = (await res.json()) as {
            suggestions?: {
              placePrediction?: {
                placeId: string;
                text?: { text: string };
                structuredFormat?: {
                  mainText?: { text: string };
                  secondaryText?: { text: string };
                };
              };
            }[];
          };
          const places: Place[] = (body.suggestions ?? []).flatMap((suggestion) => {
            const p = suggestion.placePrediction;
            if (!p) return [];
            const full = p.text?.text ?? '';
            return [
              {
                id: `place:${p.placeId}`,
                name: p.structuredFormat?.mainText?.text || full.split(',')[0],
                address: p.structuredFormat?.secondaryText?.text || full,
                location: null,
              },
            ];
          });
          if (places.length > 0) return places;
        }
      } catch {}
    }

    try {
      const params: Record<string, string | number> = {
        q: trimmed,
        session_token: sessionToken,
      };
      if (near) {
        params.lat = near.latitude;
        params.lng = near.longitude;
      }
      const suggestions = await request<RawPlaceSuggestion[]>({
        url: '/places/autocomplete',
        params,
        signal,
      });
      if (Array.isArray(suggestions) && suggestions.length > 0) {
        return suggestions.map((s) => ({
          id: s.id,
          name: s.name,
          address: s.address,
          location: null,
        }));
      }
    } catch {}

    return [];
  },

  getPlaceLocation: async (placeId: string, signal?: AbortSignal): Promise<GeoPoint | null> => {
    const isGooglePrefixed = placeId.startsWith('place:');
    const rawId = isGooglePrefixed ? placeId.slice('place:'.length) : placeId;
    if (!rawId) return null;

    const token = sessionToken;
    if (isGooglePrefixed && GOOGLE_API_KEY) {
      try {
        const res = await fetch(
          `${PLACES_DETAILS_URL}/${encodeURIComponent(rawId)}?sessionToken=${encodeURIComponent(token)}`,
          {
            signal,
            timeoutMs: PLACES_TIMEOUT_MS,
            headers: {
              'X-Goog-Api-Key': GOOGLE_API_KEY,
              'X-Goog-FieldMask': 'location',
              ...APP_RESTRICTION_HEADERS,
            },
          },
        );
        if (res.ok) {
          newSessionToken();
          const body = (await res.json()) as { location?: { latitude: number; longitude: number } };
          if (body.location) {
            return { latitude: body.location.latitude, longitude: body.location.longitude };
          }
        }
      } catch {}
    }

    if (!PLACE_ID_PATTERN.test(rawId)) return null;
    try {
      const detail = await request<RawPlaceDetail>({
        url: `/places/${encodeURIComponent(rawId)}`,
        params: { session_token: token },
        signal,
      });
      newSessionToken();
      const lat = Number(detail.latitude);
      const lng = Number(detail.longitude);
      return Number.isFinite(lat) && Number.isFinite(lng)
        ? { latitude: lat, longitude: lng }
        : null;
    } catch {
      return null;
    }
  },

  reverseGeocode: async (
    point: GeoPoint,
    signal?: AbortSignal,
  ): Promise<{ id: string; name: string; address: string; location: GeoPoint } | null> => {
    try {
      const detail = await request<RawPlaceDetail | null>({
        url: '/places/reverse',
        params: { lat: point.latitude, lng: point.longitude },
        signal,
      });
      if (!detail || (!detail.name?.trim() && !detail.address?.trim())) return null;
      const lat = Number(detail.latitude);
      const lng = Number(detail.longitude);
      return {
        id: detail.id,
        name: detail.name?.trim() ?? '',
        address: detail.address?.trim() ?? '',
        location:
          Number.isFinite(lat) && Number.isFinite(lng) ? { latitude: lat, longitude: lng } : point,
      };
    } catch {
      return null;
    }
  },

  listAddresses: async (signal?: AbortSignal): Promise<SavedAddress[]> => {
    const res = await request<RawSavedAddress[]>({ url: '/customers/me/addresses', signal });
    return (res ?? []).map((a) => mapSavedAddress(a));
  },

  saveAddress: async (input: SaveAddressInput): Promise<SavedAddress> => {
    const userPhone = getUser()?.phone;
    if (!input.location) throw new Error('Choose a location before saving this address.');
    const [address] = await reverseGeocodeWithTimeout(input.location).catch(() => []);
    if (!address?.city || !address.region || !address.postalCode) {
      throw new Error('Could not determine the city, state and postal code for this location.');
    }
    const contactName = input.contact?.name?.trim() || getUser()?.name?.trim();
    if (!contactName) throw new Error('Add a contact name before saving this address.');
    const contactPhone = formatIndianPhone(input.contact?.phone) ?? formatIndianPhone(userPhone);
    if (!contactPhone) throw new Error('Add a contact phone number before saving this address.');

    const backendLabel = toBackendLabel(input.label);
    const houseNumber = (input.houseNumber ?? input.contact?.houseNumber)?.trim() || null;
    const landmark =
      input.customName?.trim() || (backendLabel !== 'OTHER' ? undefined : input.name.trim());

    const res = await request<RawSavedAddress>({
      method: 'POST',
      url: '/customers/me/addresses',
      data: {
        label: backendLabel,
        contact_name: contactName,
        contact_phone: contactPhone,
        address_line_1: input.address,
        ...(houseNumber ? { address_line_2: houseNumber } : {}),
        city: address.city,
        state: address.region,
        postal_code: address.postalCode,
        latitude: input.location.latitude,
        longitude: input.location.longitude,
        ...(landmark ? { landmark } : {}),
        is_default: false,
        is_favorite: input.isFavorite ?? false,
      },
    });
    return mapSavedAddress(res, {
      location: input.location,
      isFavorite: Boolean(res.is_favorite ?? input.isFavorite ?? res.is_default),
    });
  },

  updateAddress: async (id: string, input: UpdateAddressInput): Promise<SavedAddress> => {
    const location = input.location;
    const geo = location ? (await reverseGeocodeWithTimeout(location).catch(() => []))[0] : null;
    if (location && (!geo?.city || !geo.region || !geo.postalCode)) {
      throw new Error('Could not determine the city, state and postal code for this location.');
    }

    const trimmedName = input.name?.trim();
    const isDefaultLabelName =
      trimmedName !== undefined &&
      ((input.label === 'home' && trimmedName.toLowerCase() === 'home') ||
        (input.label === 'work' &&
          (trimmedName.toLowerCase() === 'shop' || trimmedName.toLowerCase() === 'work')));
    const formattedPhone = formatIndianPhone(input.contactPhone);

    const res = await request<RawSavedAddress>({
      method: 'PATCH',
      url: `/customers/me/addresses/${id}`,
      data: {
        ...(input.label ? { label: toBackendLabel(input.label) } : {}),
        ...(input.address?.trim() ? { address_line_1: input.address.trim() } : {}),
        ...(trimmedName !== undefined
          ? { landmark: isDefaultLabelName || trimmedName.length === 0 ? null : trimmedName }
          : {}),
        ...(input.houseNumber !== undefined
          ? { address_line_2: input.houseNumber.trim() || null }
          : {}),
        ...(input.contactName?.trim() ? { contact_name: input.contactName.trim() } : {}),
        ...(formattedPhone ? { contact_phone: formattedPhone } : {}),
        ...(location && geo
          ? {
              latitude: location.latitude,
              longitude: location.longitude,
              city: geo.city,
              state: geo.region,
              postal_code: geo.postalCode,
            }
          : {}),
      },
    });
    return mapSavedAddress(res);
  },

  saveContact: async (
    id: string,
    contact: { name: string; phone: string; houseNumber: string },
  ): Promise<SavedAddress> => {
    const formattedPhone = formatIndianPhone(contact.phone) ?? contact.phone.trim();
    const res = await request<RawSavedAddress>({
      method: 'PATCH',
      url: `/customers/me/addresses/${id}`,
      data: {
        contact_name: contact.name.trim(),
        contact_phone: formattedPhone,
        address_line_2: contact.houseNumber.trim() || null,
      },
    });
    return mapSavedAddress(res);
  },

  toggleFavorite: async (id: string, isFavorite: boolean): Promise<SavedAddress> => {
    const res = await request<RawSavedAddress>({
      method: 'PATCH',
      url: `/customers/me/addresses/${id}`,
      data: { is_favorite: isFavorite },
    });
    return mapSavedAddress(res);
  },

  deleteAddress: (id: string) => {
    return request<null>({ method: 'DELETE', url: `/customers/me/addresses/${id}` });
  },

  listContacts: async (signal?: AbortSignal): Promise<SavedContact[]> => {
    const res = await request<RawSavedContact[]>({ url: '/customers/me/contacts', signal });
    return (res ?? []).map(mapSavedContact);
  },

  createContact: async (input: CreateSavedContactInput): Promise<SavedContact> => {
    const phone = formatIndianPhone(input.phone) ?? input.phone.trim();
    const res = await request<RawSavedContact>({
      method: 'POST',
      url: '/customers/me/contacts',
      data: {
        name: input.name.trim(),
        phone,
        contact_type: input.contactType,
        ...(input.email?.trim() ? { email: input.email.trim() } : {}),
        is_default: input.isDefault ?? false,
      },
    });
    return mapSavedContact(res);
  },
};

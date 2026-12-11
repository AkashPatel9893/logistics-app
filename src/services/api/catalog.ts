import { estimateMinutesFromKm } from '@/utils/geo';

import { ApiError } from '@/utils/error';
import { request } from './client';
import type {
  Coupon,
  CouponSummary,
  GeoPoint,
  NearbyVehicleSummary,
  OfferBanner,
  RideQuote,
  RideQuoteOption,
  VehicleCatalog,
  VehicleType,
} from '@/types/api-models';

export interface QuoteInput {
  pickup: GeoPoint | null;
  drop: GeoPoint | null;
  via?: GeoPoint[];
  couponCode: string | null;
  priority?: boolean;
}

interface RawVehicleType {
  id: string;
  display_name?: string | null;
  code?: string | null;
  category?: string | null;
  description?: string | null;
  max_payload_kg?: number | string | null;
  cargo_length_cm?: number | string | null;
  cargo_width_cm?: number | string | null;
  cargo_height_cm?: number | string | null;
  image_url?: string | null;
  is_recommended?: boolean;
  sort_order?: number | null;
}

interface RawQuoteComponent {
  component_type: string;
  description: string;
  quantity?: number | string;
  amount: number | string;
}

interface RawPricingQuote {
  id: string;
  subtotal?: number | string | null;
  tax_amount?: number | string | null;
  discount_amount?: number | string | null;
  total_amount?: number | string | null;
  duration_seconds?: number | string | null;
  distance_meters?: number | string | null;
  expires_at?: string | null;
  priority_available?: boolean;
  is_priority?: boolean;
  priority_amount?: number | string | null;
  components?: RawQuoteComponent[];
  booking_notes?: unknown;
  restricted_items?: unknown;
}

interface QuoteWithRejection extends RawPricingQuote {
  couponRejection: string | null;
}

interface RawConfigResponse {
  max_order_stops?: number | string;
  otp_length?: number | string;
  quote_ttl_seconds?: number | string;
  booking_rules?: unknown;
  restricted_items?: unknown;
}

interface RawOfferBanner {
  id: string | number;
  image_url?: string | null;
  alt_text?: string | null;
  coupon_code?: string | null;
  deep_link?: string | null;
}

interface RawNearbyResponse {
  vehicles?: {
    vehicle_type_id: string | number;
    count?: number | null;
    nearest_eta_minutes?: number | null;
  }[];
}

interface RawCoupon {
  code: string;
  title?: string | null;
  description?: string | null;
  discount_type?: string | null;
  discount_value?: number | string | null;
  max_discount?: number | string | null;
  min_fare?: number | string | null;
  vehicle_type_codes?: string[] | null;
  valid_until?: string | null;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MIN_COUPON_LENGTH = 3;
const MAX_COUPON_LENGTH = 32;
const DEFAULT_QUOTE_TTL_SECONDS = 300;

function requiredAmount(value: unknown): number {
  if (value == null || value === '' || !Number.isFinite(Number(value))) {
    throw new Error('The price is unavailable. Please try again.');
  }
  return Number(value);
}

function preDiscountFare(subtotal: number, tax: number, discount: number, total: number): number {
  if (discount <= 0) return total;
  if (tax > 0 && subtotal > discount) {
    const preDiscountTax = tax * (subtotal / (subtotal - discount));
    return Math.round(Math.max(subtotal + preDiscountTax, total + discount) * 100) / 100;
  }
  return Math.round(Math.max(subtotal + tax, total + discount) * 100) / 100;
}

function quoteAmounts(
  res: RawPricingQuote,
  couponCode: string | null,
  couponRejection: string | null,
) {
  const subtotal = requiredAmount(res.subtotal);
  const tax = requiredAmount(res.tax_amount);
  const total = requiredAmount(res.total_amount);
  const discount = requiredAmount(res.discount_amount);
  return {
    fare: preDiscountFare(subtotal, tax, discount, total),
    coupon: !couponCode
      ? null
      : discount > 0
        ? ({ valid: true, discount } as const)
        : ({
            valid: false,
            reason: couponRejection ?? 'This coupon does not apply to this vehicle or fare.',
          } as const),
  };
}

function normalizeCouponForQuote(raw: string | null): {
  code: string | null;
  clientRejection: string | null;
} {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) return { code: null, clientRejection: null };
  if (trimmed.length < MIN_COUPON_LENGTH) {
    return {
      code: null,
      clientRejection: `Coupon code must be at least ${MIN_COUPON_LENGTH} characters.`,
    };
  }
  if (trimmed.length > MAX_COUPON_LENGTH) {
    return {
      code: null,
      clientRejection: `Coupon code must be at most ${MAX_COUPON_LENGTH} characters.`,
    };
  }
  return { code: trimmed.toUpperCase(), clientRejection: null };
}

function tripMinutes(res: RawPricingQuote): number | null {
  const seconds = Number(res.duration_seconds);
  if (seconds > 0) return Math.max(1, Math.ceil(seconds / 60));
  const meters = Number(res.distance_meters);
  return meters > 0 ? estimateMinutesFromKm(meters / 1000) : null;
}

function sortRawVehicleTypes(items: readonly RawVehicleType[]): RawVehicleType[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const orderA = a.item.sort_order ?? Number.MAX_SAFE_INTEGER;
      const orderB = b.item.sort_order ?? Number.MAX_SAFE_INTEGER;
      return orderA - orderB || a.index - b.index;
    })
    .map(({ item }) => item);
}

function mapRawVehicleType(v: RawVehicleType): VehicleType & { isRecommended?: boolean } {
  const capacityKg = Number(v.max_payload_kg) || 0;
  return {
    id: v.id,
    name: v.display_name || '—',
    description: v.description ?? (capacityKg ? `${capacityKg} kg payload` : ''),
    capacityKg,
    code: v.code ?? null,
    category: v.category ?? null,
    cargoSizeCm:
      v.cargo_length_cm && v.cargo_width_cm && v.cargo_height_cm
        ? {
            length: Number(v.cargo_length_cm),
            width: Number(v.cargo_width_cm),
            height: Number(v.cargo_height_cm),
          }
        : null,
    imageUrl: v.image_url ?? null,
    isRecommended: v.is_recommended === true,
  };
}

function formatLineLabel(line: RawQuoteComponent): string {
  const desc = line.description?.trim();
  if (desc) return desc;
  return line.component_type === 'DISTANCE_CHARGE' ? 'Distance charge' : line.component_type;
}

function mapRideQuoteOption(
  vehicle: VehicleType & { isRecommended?: boolean },
  res: QuoteWithRejection,
  couponCode: string | null,
  nearby: NearbyVehicleSummary | null,
): RideQuoteOption {
  const description =
    vehicle.description || (vehicle.capacityKg ? `${vehicle.capacityKg} kg capacity` : '');
  return {
    vehicleId: vehicle.id,
    quoteId: res.id,
    name: vehicle.name || '—',
    vehicleCode: vehicle.code ?? null,
    description,
    imageUrl: vehicle.imageUrl ?? null,
    etaMinutes: nearby?.nearestEtaMinutes ?? null,
    nearbyCount: nearby?.count ?? null,
    expiresAt: res.expires_at ?? null,
    tripMinutes: tripMinutes(res),
    isRecommended: vehicle.isRecommended === true,
    bookingNotes: toTextList(res.booking_notes),
    restrictedItems: toTextList(res.restricted_items),
    ...quoteAmounts(res, couponCode, res.couponRejection),
    priority: {
      available: Boolean(res.priority_available),
      active: Boolean(res.is_priority),
      amount: res.priority_amount != null ? Number(res.priority_amount) : null,
    },
    breakdown: {
      lines: (res.components ?? []).map((line) => ({
        type: line.component_type,
        label: formatLineLabel(line),
        amount: requiredAmount(line.amount),
      })),
      subtotal: requiredAmount(res.subtotal),
      tax: requiredAmount(res.tax_amount),
      discount: requiredAmount(res.discount_amount),
      total: requiredAmount(res.total_amount),
    },
  };
}

async function fetchVehicleQuote(
  vehicleTypeId: string,
  stops: { latitude: number; longitude: number }[],
  rawCouponCode: string | null,
  priority: boolean,
  signal?: AbortSignal,
): Promise<QuoteWithRejection> {
  const { code: normalizedCoupon, clientRejection } = normalizeCouponForQuote(rawCouponCode);

  const postQuote = (couponCode: string | null, usePriority: boolean) =>
    request<RawPricingQuote>({
      method: 'POST',
      url: '/pricing/quote',
      data: {
        vehicle_type_id: vehicleTypeId,
        stops,
        ...(couponCode ? { coupon_code: couponCode } : {}),
        ...(usePriority ? { priority: true } : {}),
      },
      signal,
    });

  const execute = async (
    couponCode: string | null,
    usePriority: boolean,
  ): Promise<QuoteWithRejection> => {
    try {
      return {
        ...(await postQuote(couponCode, usePriority)),
        couponRejection: clientRejection,
      };
    } catch (error) {
      if (usePriority && error instanceof ApiError && error.code === 'PRIORITY_NOT_AVAILABLE') {
        return execute(couponCode, false);
      }
      const isCouponError =
        couponCode && error instanceof ApiError && error.code?.startsWith('COUPON_');
      if (isCouponError) {
        const fallback = await execute(null, usePriority);
        return {
          ...fallback,
          couponRejection: error.message,
        };
      }
      throw error;
    }
  };

  return execute(normalizedCoupon, priority);
}

export interface AppRules {
  maxOrderStops: number;
  otpLength: number;
  quoteTtlSeconds: number;
  bookingRules?: string[];
  restrictedItems?: string[];
}

function toTextList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value.filter(
    (item): item is string => typeof item === 'string' && item.trim() !== '',
  );
  return items.length > 0 ? items : undefined;
}

interface RawContentBlock {
  title?: string | null;
  steps?: unknown;
  version?: number | null;
}

/** CMS-edited app text (`GET /content/{key}`): a title and its steps. */
export interface ContentBlock {
  title: string;
  steps: string[];
  version: number;
}

export const catalogApi = {
  /**
   * The CMS text for `key` (English when the language has none), or null when the backend has
   * none yet (404 CONTENT_NOT_FOUND): the app then keeps its built-in text.
   */
  getContent: async (
    key: string,
    language: string,
    signal?: AbortSignal,
  ): Promise<ContentBlock | null> => {
    try {
      const res = await request<RawContentBlock>({
        url: `/content/${encodeURIComponent(key)}`,
        params: { language },
        signal,
      });
      const steps = toTextList(res.steps) ?? [];
      const title = res.title?.trim() ?? '';
      if (!title || steps.length === 0) return null;
      return { title, steps: [...steps], version: Number(res.version) || 0 };
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },

  getRules: async (language?: string, signal?: AbortSignal): Promise<AppRules> => {
    const res = await request<RawConfigResponse>({
      url: '/config',
      params: language ? { language } : undefined,
      signal,
    });
    const quoteTtl = Number(res.quote_ttl_seconds);
    return {
      maxOrderStops: Number(res.max_order_stops),
      otpLength: Number(res.otp_length),
      quoteTtlSeconds:
        Number.isFinite(quoteTtl) && quoteTtl > 0 ? quoteTtl : DEFAULT_QUOTE_TTL_SECONDS,
      bookingRules: toTextList(res.booking_rules),
      restrictedItems: toTextList(res.restricted_items),
    };
  },

  isServiceable: async ({ latitude, longitude }: GeoPoint): Promise<boolean> => {
    const res = await request<{ serviceable: boolean }>({
      url: '/serviceability',
      params: { lat: latitude, lng: longitude },
    });
    return res.serviceable;
  },

  getVehicles: async (signal?: AbortSignal): Promise<VehicleCatalog> => {
    const res = await request<RawVehicleType[]>({ url: '/vehicle-types', signal });
    const list: VehicleType[] = sortRawVehicleTypes(res ?? []).map((v) => {
      const mapped = mapRawVehicleType(v);
      return {
        id: mapped.id,
        name: mapped.name,
        description: mapped.description,
        capacityKg: mapped.capacityKg,
        code: mapped.code,
        category: mapped.category,
        cargoSizeCm: mapped.cargoSizeCm,
        imageUrl: mapped.imageUrl,
      };
    });
    return {
      featured: list.slice(0, 2),
      standard: list.slice(2),
    };
  },

  trackBanner: (campaignId: string, type: 'IMPRESSION' | 'CLICK'): void => {
    if (!UUID_PATTERN.test(campaignId)) return;
    request({
      method: 'POST',
      url: '/marketing/events',
      data: { campaign_id: campaignId, type },
    }).catch(() => undefined);
  },

  getOfferBanners: async (signal?: AbortSignal): Promise<OfferBanner[]> => {
    try {
      const res = await request<RawOfferBanner[]>({ url: '/offers/banners', signal });
      if (Array.isArray(res) && res.length > 0) {
        return res
          .filter(
            (b): b is RawOfferBanner & { image_url: string } =>
              typeof b.image_url === 'string' && b.image_url.length > 0,
          )
          .map((b) => ({
            id: String(b.id),
            imageUrl: b.image_url,
            altText: b.alt_text ?? '',
            couponCode: b.coupon_code ?? null,
            deepLink: b.deep_link?.trim() || null,
          }));
      }
    } catch {}
    return [];
  },

  getNearbyVehicles: async (
    lat: number,
    lng: number,
    signal?: AbortSignal,
  ): Promise<NearbyVehicleSummary[]> => {
    const nearby = await request<RawNearbyResponse>({
      url: '/vehicles/nearby',
      params: { lat, lng },
      signal,
    });
    return (nearby?.vehicles ?? []).map((v) => ({
      vehicleTypeId: String(v.vehicle_type_id),
      count: Math.max(0, Number(v.count) || 0),
      nearestEtaMinutes: typeof v.nearest_eta_minutes === 'number' ? v.nearest_eta_minutes : null,
    }));
  },

  quoteVehicle: async (
    vehicleId: string,
    input: QuoteInput,
    signal?: AbortSignal,
    options?: { vehicle?: VehicleType | null; nearby?: NearbyVehicleSummary | null },
  ): Promise<RideQuote> => {
    if (!input.pickup) throw new Error('Choose your pickup location to see prices.');
    if (!input.drop) throw new Error('Choose your drop location to see prices.');
    const stops = [input.pickup, ...(input.via ?? []), input.drop].map((point) => ({
      latitude: point.latitude,
      longitude: point.longitude,
    }));

    const [vehicle, nearbyList, quoteRes] = await Promise.all([
      options?.vehicle
        ? Promise.resolve(options.vehicle)
        : request<RawVehicleType[]>({ url: '/vehicle-types', signal }).then((list) => {
            const found = (list ?? []).find((v) => v.id === vehicleId);
            return found ? mapRawVehicleType(found) : null;
          }),
      options?.nearby !== undefined
        ? Promise.resolve(options.nearby ? [options.nearby] : [])
        : catalogApi
            .getNearbyVehicles(input.pickup.latitude, input.pickup.longitude, signal)
            .catch(() => [] as NearbyVehicleSummary[]),
      fetchVehicleQuote(vehicleId, stops, input.couponCode, Boolean(input.priority), signal),
    ]);

    if (!vehicle) throw new Error('This vehicle is no longer available.');
    const nearby = nearbyList.find((n) => n.vehicleTypeId === vehicle.id) ?? null;
    const meters = Number(quoteRes.distance_meters);
    return {
      distanceKm: meters ? Number((meters / 1000).toFixed(1)) : null,
      couponCode: input.couponCode,
      options: [mapRideQuoteOption(vehicle, quoteRes, input.couponCode, nearby)],
    };
  },

  getQuote: async (
    input: QuoteInput,
    signal?: AbortSignal,
    cachedVehicles?: VehicleType[],
  ): Promise<RideQuote> => {
    if (!input.pickup) throw new Error('Choose your pickup location to see prices.');
    if (!input.drop) throw new Error('Choose your drop location to see prices.');
    const [vehicles, nearbyList] = await Promise.all([
      cachedVehicles && cachedVehicles.length > 0
        ? Promise.resolve(cachedVehicles)
        : request<RawVehicleType[]>({ url: '/vehicle-types', signal }).then((list) =>
            sortRawVehicleTypes(list ?? []).map(mapRawVehicleType),
          ),
      catalogApi
        .getNearbyVehicles(input.pickup.latitude, input.pickup.longitude, signal)
        .catch(() => [] as NearbyVehicleSummary[]),
    ]);
    const nearbyByType = new Map(nearbyList.map((item) => [item.vehicleTypeId, item]));
    const stops = [input.pickup, ...(input.via ?? []), input.drop].map((point) => ({
      latitude: point.latitude,
      longitude: point.longitude,
    }));

    const quotes = await Promise.allSettled(
      vehicles.map((vehicle) =>
        fetchVehicleQuote(vehicle.id, stops, input.couponCode, Boolean(input.priority), signal),
      ),
    );

    const priced = quotes.flatMap((quote, index) =>
      quote.status === 'fulfilled' ? [{ vehicle: vehicles[index], res: quote.value }] : [],
    );
    if (priced.length === 0) {
      const failed = quotes.find((quote) => quote.status === 'rejected');
      throw failed?.status === 'rejected' ? failed.reason : new Error('No vehicles available');
    }

    const meters = Number(priced[0].res.distance_meters);
    return {
      distanceKm: meters ? Number((meters / 1000).toFixed(1)) : null,
      couponCode: input.couponCode,
      options: priced.map(({ vehicle, res }) =>
        mapRideQuoteOption(vehicle, res, input.couponCode, nearbyByType.get(vehicle.id) ?? null),
      ),
    };
  },

  listCoupons: async (signal?: AbortSignal): Promise<Coupon[]> => {
    const coupons = await request<RawCoupon[]>({ url: '/coupons', signal });
    return (coupons ?? []).map((c) => ({
      code: String(c.code),
      title: c.title ?? String(c.code),
      description: c.description ?? '',
      discountType: String(c.discount_type ?? '').toUpperCase(),
      discountValue: Number(c.discount_value) || 0,
      maxDiscount: c.max_discount != null ? Number(c.max_discount) : null,
      minFare: c.min_fare != null ? Number(c.min_fare) : null,
      vehicleTypeCodes: Array.isArray(c.vehicle_type_codes) ? c.vehicle_type_codes : null,
      validUntil: c.valid_until ?? null,
    }));
  },

  validateCoupon: async (code: string): Promise<CouponSummary> => {
    const wanted = code.trim().toUpperCase();
    if (wanted.length < MIN_COUPON_LENGTH) {
      throw new Error(`Coupon code must be at least ${MIN_COUPON_LENGTH} characters.`);
    }
    if (wanted.length > MAX_COUPON_LENGTH) {
      throw new Error(`Coupon code must be at most ${MAX_COUPON_LENGTH} characters.`);
    }
    const coupons = await request<RawCoupon[]>({ url: '/coupons' });
    const match = (coupons ?? []).find((c) => String(c.code).toUpperCase() === wanted);
    if (!match) throw new Error('This coupon code is not valid for your account.');
    return {
      code: match.code,
      title: match.title ?? match.code,
      description: match.description ?? '',
    };
  },
};

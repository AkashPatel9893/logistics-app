import { estimateMinutesFromKm } from '@/utils/geo';

import { ApiError } from '@/utils/error';
import { request } from './client';
import type {
  Coupon,
  CouponSummary,
  GeoPoint,
  OfferBanner,
  RideQuote,
  RideQuoteOption,
  VehicleCatalog,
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

function requiredAmount(value: unknown): number {
  if (value == null || value === '' || !Number.isFinite(Number(value))) {
    throw new Error('The price is unavailable. Please try again.');
  }
  return Number(value);
}

function quoteAmounts(
  res: RawPricingQuote,
  couponCode: string | null,
  couponRejection: string | null,
) {
  const total = requiredAmount(res.total_amount);
  const discount = requiredAmount(res.discount_amount);
  return {
    fare: Math.round((total + discount) * 100) / 100,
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

function tripMinutes(res: RawPricingQuote): number | null {
  const seconds = Number(res.duration_seconds);
  if (seconds > 0) return Math.max(1, Math.ceil(seconds / 60));
  const meters = Number(res.distance_meters);
  return meters > 0 ? estimateMinutesFromKm(meters / 1000) : null;
}

function mapRideQuoteOption(
  vtype: RawVehicleType,
  res: QuoteWithRejection,
  couponCode: string | null,
  etaByType: Map<string, number>,
): RideQuoteOption {
  return {
    vehicleId: vtype.id,
    quoteId: res.id,
    name: vtype.display_name || '—',
    vehicleCode: vtype.code ?? null,
    description:
      vtype.description ??
      (Number(vtype.max_payload_kg) ? `${Number(vtype.max_payload_kg)} kg capacity` : ''),
    imageUrl: vtype.image_url ?? null,
    etaMinutes: etaByType.get(String(vtype.id)) ?? null,
    tripMinutes: tripMinutes(res),
    isRecommended: vtype.is_recommended === true,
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
        label:
          line.component_type === 'DISTANCE_CHARGE'
            ? `Extra distance (${Number(line.quantity).toFixed(1)} km)`
            : line.description,
        amount: requiredAmount(line.amount),
      })),
      subtotal: requiredAmount(res.subtotal),
      tax: requiredAmount(res.tax_amount),
      discount: requiredAmount(res.discount_amount),
      total: requiredAmount(res.total_amount),
    },
  };
}

export interface AppRules {
  maxOrderStops: number;
  otpLength: number;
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

  getRules: async (signal?: AbortSignal): Promise<AppRules> => {
    const res = await request<RawConfigResponse>({ url: '/config', signal });
    return {
      maxOrderStops: Number(res.max_order_stops),
      otpLength: Number(res.otp_length),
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
    const list = (res ?? []).map((v) => {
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
      };
    });
    return {
      featured: list.slice(0, 2),
      standard: list.slice(2),
    };
  },

  trackBanner: (campaignId: string, type: 'IMPRESSION' | 'CLICK'): void => {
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

  getNearbyEtas: async (point: GeoPoint, signal?: AbortSignal): Promise<Map<string, number>> => {
    const nearby = await request<RawNearbyResponse>({
      url: '/vehicles/nearby',
      params: { lat: point.latitude, lng: point.longitude },
      signal,
    });
    return new Map<string, number>(
      (nearby?.vehicles ?? [])
        .filter(
          (v): v is { vehicle_type_id: string | number; nearest_eta_minutes: number } =>
            typeof v.nearest_eta_minutes === 'number',
        )
        .map((v) => [String(v.vehicle_type_id), v.nearest_eta_minutes]),
    );
  },

  getQuote: async (input: QuoteInput, signal?: AbortSignal): Promise<RideQuote> => {
    if (!input.pickup) throw new Error('Choose your pickup location to see prices.');
    if (!input.drop) throw new Error('Choose your drop location to see prices.');
    const [types, etaByType] = await Promise.all([
      request<RawVehicleType[]>({ url: '/vehicle-types', signal }),
      catalogApi.getNearbyEtas(input.pickup, signal).catch(() => new Map<string, number>()),
    ]);
    const stops = [input.pickup, ...(input.via ?? []), input.drop].map((point) => ({
      latitude: point.latitude,
      longitude: point.longitude,
    }));

    const requestQuote = (vehicleTypeId: string, couponCode: string | null, priority: boolean) =>
      request<RawPricingQuote>({
        method: 'POST',
        url: '/pricing/quote',
        data: {
          vehicle_type_id: vehicleTypeId,
          stops,
          ...(couponCode ? { coupon_code: couponCode } : {}),
          ...(priority ? { priority: true } : {}),
        },
        signal,
      });

    const quoteVehicle = async (
      vehicleTypeId: string,
      couponCode: string | null,
      priority: boolean,
    ): Promise<QuoteWithRejection> => {
      try {
        return {
          ...(await requestQuote(vehicleTypeId, couponCode, priority)),
          couponRejection: null,
        };
      } catch (error) {
        if (priority && error instanceof ApiError && error.code === 'PRIORITY_NOT_AVAILABLE') {
          return quoteVehicle(vehicleTypeId, couponCode, false);
        }
        const isCouponError =
          couponCode && error instanceof ApiError && error.code?.startsWith('COUPON_');
        if (isCouponError) {
          const fallback = await quoteVehicle(vehicleTypeId, null, priority);
          return {
            ...fallback,
            couponRejection: error.message,
          };
        }
        throw error;
      }
    };

    const quotes = await Promise.allSettled(
      (types ?? []).map((vtype) =>
        quoteVehicle(vtype.id, input.couponCode, Boolean(input.priority)),
      ),
    );

    const priced = quotes.flatMap((quote, index) =>
      quote.status === 'fulfilled' ? [{ vtype: types[index], res: quote.value }] : [],
    );
    if (priced.length === 0) {
      const failed = quotes.find((quote) => quote.status === 'rejected');
      throw failed?.status === 'rejected' ? failed.reason : new Error('No vehicles available');
    }

    const meters = Number(priced[0].res.distance_meters);
    return {
      distanceKm: meters ? Number((meters / 1000).toFixed(1)) : null,
      couponCode: input.couponCode,
      options: priced.map(({ vtype, res }) =>
        mapRideQuoteOption(vtype, res, input.couponCode, etaByType),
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

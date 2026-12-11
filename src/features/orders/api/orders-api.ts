import { File, Paths } from 'expo-file-system';

import { API_BASE_URL } from '@/constants/env';
import { getToken, getUser } from '@/services/auth/token-storage';
import { LegacyLocation, type LocationGeocodedAddress } from '@/services/location/location';
import { storage } from '@/services/storage';

import { ApiError } from '@/utils/error';
import { formatFare } from '@/utils/format';
import { catalogApi } from '@/services/api/catalog';
import { request, refreshSessionToken } from '@/services/api/client';
import type {
  CreateOrderInput,
  GoodsClaim,
  GoodsClaimInput,
  OrderHistoryEvent,
  Order,
  SharedTracking,
  TrackingShare,
} from '@/types/api-models';
import {
  mapFastApiOrder,
  mapFastApiSharedTracking,
  type RawOrderResponse,
  type RawSharedTrackingResponse,
  type RawTripTracking,
} from './order-mapper';

type PendingOrder = { input: string; key: string; data: unknown };

interface RawOrderHistoryItem {
  from_status?: string | null;
  to_status: string;
  actor_type?: string | null;
  reason?: string | null;
  created_at: string;
}

interface RawChatMessage {
  id: string | number;
  is_mine?: boolean;
  body?: string | null;
  created_at?: string | null;
}

interface RawGoodsClaim {
  claim_number?: string | null;
  claim_type?: string | null;
  status?: string | null;
  claimed_amount?: number | string | null;
  decided_amount?: number | string | null;
  created_at?: string | null;
}

interface RawOrdersPage {
  items?: RawOrderResponse[];
  next_cursor?: string | null;
}

interface RawChatResponse {
  items?: RawChatMessage[];
  chat_open?: boolean;
  unread_count?: number | null;
}

export interface ChatMessage {
  id: string;
  mine: boolean;
  body: string;
  createdAt: string;
}

export interface ChatThread {
  messages: ChatMessage[];
  open: boolean;
  /** Messages from the driver you have not read yet. */
  unreadCount: number;
}

function mapChatMessage(row: RawChatMessage): ChatMessage {
  return {
    id: String(row.id),
    mine: Boolean(row.is_mine),
    body: String(row.body ?? ''),
    createdAt: String(row.created_at ?? ''),
  };
}

function mapGoodsClaim(row: RawGoodsClaim): GoodsClaim {
  const money = (v: unknown) => (v == null ? null : Number(v));
  return {
    number: String(row.claim_number ?? ''),
    type: row.claim_type === 'LOST' ? 'LOST' : 'DAMAGED',
    status: String(row.status ?? ''),
    claimedAmount: money(row.claimed_amount),
    decidedAmount: money(row.decided_amount),
    createdAt: String(row.created_at ?? ''),
  };
}

function newClientMessageId(): string {
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

async function submitPendingOrder(
  storageKey: string,
  pending: PendingOrder,
  input: CreateOrderInput,
): Promise<Order> {
  try {
    const res = await request<RawOrderResponse>({
      method: 'POST',
      url: '/orders',
      headers: { 'Idempotency-Key': pending.key },
      data: pending.data,
    });
    storage.remove(storageKey);
    return mapFastApiOrder(res, input);
  } catch (error) {
    const keepPending =
      error instanceof ApiError &&
      (error.status === 408 ||
        error.status === 429 ||
        (error.status === 409 && error.code === 'IDEMPOTENCY_IN_PROGRESS'));
    if (
      error instanceof ApiError &&
      error.status !== null &&
      error.status >= 400 &&
      error.status < 500 &&
      !keepPending
    ) {
      storage.remove(storageKey);
    }
    throw error;
  }
}

const TIP_ERRORS: Record<string, string> = {
  TIP_NOT_ALLOWED_NOW: 'Tips can only be added while we are finding a driver.',
  TIP_NOT_AVAILABLE: 'Tips are not available for this order.',
  INVALID_TIP_AMOUNT: 'That tip amount is not allowed.',
  TIP_LIMIT_EXCEEDED: 'You have reached the most you can tip on this order.',
};

const STALE_QUOTE_CODES = new Set([
  'QUOTE_EXPIRED',
  'QUOTE_NOT_FOUND',
  'QUOTE_ROUTE_MISMATCH',
  'QUOTE_ALREADY_USED',
]);

let creatingOrder = false;

/** An earlier booking with no order on the server after this long never went through. */
const PENDING_SETTLE_MS = 60_000;

/**
 * A different booking is waiting on an earlier attempt whose answer never came (no network, a
 * timeout). The customer's orders say how it ended: one created since that attempt means it went
 * through, so say so rather than book twice. None, and the attempt is over a minute old, means it
 * never landed: forget it and go on with the new booking. The earlier request is never re-sent
 * here, as that could book the old trip.
 */
async function settlePendingOrder(storageKey: string, pending: PendingOrder): Promise<void> {
  const startedAt = Number(pending.key.split('-')[0]);
  const res = await request<RawOrderResponse[] | RawOrdersPage>({ url: '/orders' });
  const orders = (Array.isArray(res) ? res : (res.items ?? [])).map((o) => mapFastApiOrder(o));
  // A few seconds of slack for the phone's clock against the server's.
  const placed = Number.isFinite(startedAt)
    ? orders.find(
        (o) =>
          o.status !== 'cancelled' && o.createdAt && Date.parse(o.createdAt) >= startedAt - 5_000,
      )
    : undefined;
  if (placed) {
    storage.remove(storageKey);
    throw new ApiError(
      `Your earlier booking went through (#${placed.number}). Check Orders before booking again.`,
      'unknown',
      undefined,
      'PREVIOUS_BOOKING_PLACED',
    );
  }
  if (Number.isFinite(startedAt) && Date.now() - startedAt < PENDING_SETTLE_MS) {
    throw new ApiError(
      'Your last booking is still being confirmed. Try again in a minute.',
      'unknown',
    );
  }
  storage.remove(storageKey);
}

function addressLine(stop: CreateOrderInput['pickup']): string {
  const street = stop.street?.trim() || stop.label;
  const line = stop.houseNumber ? `${stop.houseNumber}, ${street}` : street;
  return line.slice(0, 255);
}

const HOUSE_NUMBER_SEGMENT = /^#?\d[\w/-]{0,5}$/;

function withoutHouseNumber(label: string): string {
  const parts = label.split(',').map((part) => part.trim());
  while (parts.length > 1 && HOUSE_NUMBER_SEGMENT.test(parts[0] ?? '')) parts.shift();
  return parts.filter(Boolean).join(', ');
}

function areaLabel(label: string, address: LocationGeocodedAddress): string | undefined {
  const cleaned = withoutHouseNumber(label);
  const isCityOnly = [address.city, address.subregion, address.region].some(
    (place) => place && place.trim().toLowerCase() === cleaned.trim().toLowerCase(),
  );
  const isGeneric = isCityOnly || /^(pinned|pin|current) location$/i.test(cleaned);
  const area =
    (isGeneric ? null : cleaned) || address.district || address.street || address.subregion;
  return area?.trim().slice(0, 120) || undefined;
}

export const ordersApi = {
  create: async (input: CreateOrderInput): Promise<Order> => {
    if (creatingOrder)
      throw new ApiError('A booking is already being placed. Please wait.', 'unknown');
    creatingOrder = true;
    try {
      const user = getUser();
      if (!user?.id) throw new ApiError('Please sign in again before booking.', 'unknown');
      const storageKey = `pending_order:${user.id}`;
      const inputJson = JSON.stringify({ ...input, quoteId: undefined, expectedTotal: undefined });
      const saved = storage.getString(storageKey);
      const pending = saved ? (JSON.parse(saved) as PendingOrder) : null;
      if (pending) {
        // The same trip again: re-send with the same key, so the server returns it if it was placed.
        if (pending.input === inputJson)
          return await submitPendingOrder(storageKey, pending, input);
        await settlePendingOrder(storageKey, pending);
      }
      const toStop = async (stopType: 'PICKUP' | 'DROP', stop: CreateOrderInput['pickup']) => {
        const who = stopType === 'PICKUP' ? 'sender' : 'receiver';
        if (!stop.contact?.name || !stop.contact.phone) {
          throw new ApiError(
            `Add the ${who}'s name and mobile number for "${stop.label}".`,
            'unknown',
          );
        }
        if (!stop.location)
          throw new ApiError(`Choose the location for "${stop.label}" again.`, 'unknown');
        const [address] = await LegacyLocation.reverseGeocodeAsync(stop.location);
        if (!address?.city || !address.region || !address.postalCode) {
          throw new ApiError(
            `Could not determine the city, state and postal code for "${stop.label}". Choose the location again.`,
            'unknown',
          );
        }
        return toStopPayload(stopType, stop, stop.contact, stop.location, address);
      };
      const toStopPayload = (
        stopType: 'PICKUP' | 'DROP',
        stop: CreateOrderInput['pickup'],
        contact: { name: string; phone: string },
        location: { latitude: number; longitude: number },
        address: LocationGeocodedAddress,
      ) => ({
        stop_type: stopType,
        contact_name: contact.name,
        contact_phone: contact.phone.startsWith('+') ? contact.phone : `+91${contact.phone}`,
        address_line_1: addressLine(stop),
        area_label: areaLabel(stop.label, address),
        city: address.city,
        state: address.region,
        postal_code: address.postalCode,
        latitude: location.latitude,
        longitude: location.longitude,
        instruction: stop.instruction?.trim() || null,
      });
      const stops = await Promise.all([
        toStop('PICKUP', input.pickup),
        ...(input.stops ?? []).map((stop) => toStop('DROP', stop)),
        toStop('DROP', input.drop),
      ]);

      const requote = async () => {
        const quote = await catalogApi.getQuote({
          pickup: input.pickup.location,
          drop: input.drop.location,
          via: (input.stops ?? []).flatMap((stop) => (stop.location ? [stop.location] : [])),
          couponCode: input.couponCode,
          priority: input.priority,
        });
        const chosen = quote.options.find((o) => o.vehicleId === input.vehicleId);
        if (!chosen) throw new Error('This vehicle is no longer available. Choose another.');
        // Never book at a higher price than the customer agreed to without asking them first.
        if (input.expectedTotal != null && chosen.breakdown.total > input.expectedTotal) {
          throw new ApiError(
            `The price is now ${formatFare(chosen.breakdown.total)}. Check the new fare and book again.`,
            'unknown',
            undefined,
            'PRICE_CHANGED',
          );
        }
        return chosen.quoteId;
      };

      if (!input.goods) {
        throw new ApiError('Select the goods type before booking.', 'unknown');
      }
      const goodsItem = {
        description: input.goods.description,
        category: input.goods.category,
        quantity: 1,
      };
      const place = async (priceQuoteId: string): Promise<Order> => {
        const next: PendingOrder = {
          input: inputJson,
          key: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 10)}`,
          data: {
            price_quote_id: priceQuoteId,
            stops,
            payment_method: input.paymentMethod ?? 'CASH',
            items: [goodsItem],
          },
        };
        storage.set(storageKey, JSON.stringify(next));
        return await submitPendingOrder(storageKey, next, input);
      };

      if (!input.quoteId) return await place(await requote());
      try {
        return await place(input.quoteId);
      } catch (error) {
        if (error instanceof ApiError && error.code && STALE_QUOTE_CODES.has(error.code)) {
          return await place(await requote());
        }
        throw error;
      }
    } finally {
      creatingOrder = false;
    }
  },

  list: async (signal?: AbortSignal): Promise<Order[]> =>
    (await ordersApi.listPage(null, signal)).items,

  listPage: async (
    cursor: string | null,
    signal?: AbortSignal,
  ): Promise<{ items: Order[]; nextCursor: string | null }> => {
    const res = await request<RawOrderResponse[] | RawOrdersPage>({
      url: '/orders',
      params: cursor ? { cursor } : undefined,
      signal,
    });
    const list = Array.isArray(res) ? res : (res.items ?? []);
    return {
      items: list.map((o) => mapFastApiOrder(o)),
      nextCursor: Array.isArray(res) ? null : (res.next_cursor ?? null),
    };
  },

  get: async (id: string, signal?: AbortSignal): Promise<Order> => {
    const res = await request<RawOrderResponse>({ url: `/orders/${id}`, signal });
    let tripTracking: RawTripTracking | null = null;
    if (res.active_trip_id) {
      try {
        tripTracking = await request<RawTripTracking>({
          url: `/trips/${res.active_trip_id}/tracking`,
          signal,
        });
      } catch {}
    }
    return mapFastApiOrder(res, undefined, tripTracking);
  },

  cancel: async ({
    id,
    reasonCode,
    reasonText,
  }: {
    id: string;
    reasonCode: string;
    reasonText?: string;
  }): Promise<Order> => {
    await request<unknown>({
      method: 'POST',
      url: `/orders/${id}/cancel`,
      data: { reason_code: reasonCode, reason_text: reasonText?.trim() || null },
    });
    return ordersApi.get(id);
  },

  rate: async (id: string, rating: number): Promise<Order> => {
    await request<unknown>({ method: 'POST', url: `/orders/${id}/rating`, data: { rating } });
    return { ...(await ordersApi.get(id)), rating };
  },

  share: ({ id, stopId }: { id: string; stopId?: string }) =>
    request<TrackingShare>({
      method: 'POST',
      url: `/orders/${id}/share`,
      data: stopId ? { stop_id: stopId } : {},
    }),

  invoice: (id: string, signal?: AbortSignal) =>
    request<{
      invoice_number: string;
      total_amount: string;
      currency: string;
      status: string;
      lines: { line_number: number; description: string; total: string }[];
    }>({ url: `/orders/${id}/invoice`, signal }),

  addTip: async ({ id, amount }: { id: string; amount: number }): Promise<void> => {
    try {
      await request<unknown>({
        method: 'POST',
        url: `/orders/${id}/tips`,
        headers: {
          'Idempotency-Key': `tip-${Date.now()}-${Math.random().toString(36).slice(2, 12)}-${Math.random().toString(36).slice(2, 12)}`,
        },
        data: { amount: amount.toFixed(2) },
      });
    } catch (error) {
      if (error instanceof ApiError && error.code && TIP_ERRORS[error.code]) {
        throw new ApiError(TIP_ERRORS[error.code], error.kind, error.status, error.code);
      }
      throw error;
    }
  },

  openInvoicePdf: async (id: string): Promise<void> => {
    const token = getToken()?.accessToken;
    if (!token) throw new ApiError('Please sign in again.', 'unknown');
    const url = `${API_BASE_URL.replace(/\/+$/, '')}/orders/${id}/invoice/pdf`;
    const download = (accessToken: string) =>
      File.downloadFileAsync(url, new File(Paths.cache, `invoice-${id}.pdf`), {
        headers: { Authorization: `Bearer ${accessToken}`, 'X-Client-App': 'customer' },
        idempotent: true,
      });

    const handleDownloadError = (error: unknown): never => {
      const message = String((error as Error)?.message ?? '');
      if (/404/.test(message)) {
        throw new ApiError("The invoice isn't ready yet. Try again in a minute.", 'unknown');
      }
      throw new ApiError('Could not download the invoice. Check your connection.', 'unknown');
    };

    let file: File;
    try {
      file = await download(token);
    } catch (error: unknown) {
      const message = String((error as Error)?.message ?? '');
      if (/401/.test(message)) {
        const refreshed = await refreshSessionToken();
        if (!refreshed) throw new ApiError('Please sign in again.', 'unknown');
        try {
          file = await download(refreshed);
        } catch (retryError: unknown) {
          handleDownloadError(retryError);
          return;
        }
      } else {
        handleDownloadError(error);
        return;
      }
    }
    await file.preview();
  },

  getChat: async (id: string, signal?: AbortSignal): Promise<ChatThread> => {
    const res = await request<RawChatResponse>({
      url: `/orders/${id}/chat/messages`,
      params: { limit: 100 },
      signal,
    });
    const items = Array.isArray(res?.items) ? res.items : [];
    return {
      messages: items.map(mapChatMessage),
      open: Boolean(res?.chat_open),
      unreadCount: Math.max(0, Number(res?.unread_count) || 0),
    };
  },

  sendChat: async ({ id, body }: { id: string; body: string }): Promise<ChatMessage> =>
    mapChatMessage(
      await request<RawChatMessage>({
        method: 'POST',
        url: `/orders/${id}/chat/messages`,
        data: { body, client_message_id: newClientMessageId() },
      }),
    ),

  /** Marks every message up to `messageId` as read; the backend needs the newest one seen. */
  markChatRead: async (id: string, messageId: string): Promise<void> => {
    await request<unknown>({
      method: 'POST',
      url: `/orders/${id}/chat/read`,
      data: { message_id: messageId },
    });
  },

  getGoodsClaim: async (id: string, signal?: AbortSignal): Promise<GoodsClaim | null> => {
    try {
      return mapGoodsClaim(
        await request<RawGoodsClaim>({ url: `/orders/${id}/goods-claim`, signal }),
      );
    } catch (error) {
      if (error instanceof ApiError && error.code === 'CLAIM_NOT_FOUND') return null;
      throw error;
    }
  },

  fileGoodsClaim: async (input: GoodsClaimInput): Promise<GoodsClaim> =>
    mapGoodsClaim(
      await request<RawGoodsClaim>({
        method: 'POST',
        url: `/orders/${input.orderId}/goods-claims`,
        data: {
          claim_type: input.type,
          description: input.description,
          claimed_amount: input.claimedAmount ?? null,
          photo_upload_ids: input.photoUploadIds ?? [],
        },
      }),
    ),

  /** Uploads one claim photo and returns its upload id, for `fileGoodsClaim`. */
  uploadClaimPhoto: async (photo: {
    uri: string;
    mimeType: string;
    fileName: string;
  }): Promise<string> => {
    const form = new FormData();
    // React Native's file part: the native client streams the file from `uri`.
    form.append('file', {
      uri: photo.uri,
      name: photo.fileName,
      type: photo.mimeType,
    } as unknown as Blob);
    form.append('kind', 'CLAIM_PHOTO');
    const res = await request<{ upload_id: string }>({
      method: 'POST',
      url: '/uploads',
      data: form,
    });
    return res.upload_id;
  },

  history: async (id: string, signal?: AbortSignal): Promise<OrderHistoryEvent[]> => {
    const res = await request<RawOrderHistoryItem[]>({ url: `/orders/${id}/history`, signal });
    return (Array.isArray(res) ? res : [])
      .filter((item) => typeof item?.to_status === 'string' && item.to_status)
      .map((item) => ({
        toStatus: item.to_status,
        actorType: item.actor_type ?? 'SYSTEM',
        reason: item.reason?.trim() || null,
        createdAt: item.created_at,
      }));
  },

  getSharedTracking: async (token: string, signal?: AbortSignal): Promise<SharedTracking> =>
    mapFastApiSharedTracking(
      await request<RawSharedTrackingResponse>({ url: `/tracking/${token}`, signal }),
    ),
};

import { File, Paths } from 'expo-file-system';

import { API_BASE_URL } from '@/constants/env';
import { getToken, getUser } from '@/services/auth/token-storage';
import {
  reverseGeocodeWithTimeout,
  type LocationGeocodedAddress,
} from '@/services/location/location';
import { storage } from '@/services/storage';
import { catalogApi } from '@/services/api/catalog';
import { request, refreshSessionToken } from '@/services/api/client';
import type {
  CreateOrderInput,
  GoodsClaim,
  GoodsClaimInput,
  Order,
  OrderDocument,
  OrderHistoryEvent,
  OrderPaymentPreview,
  SharedTracking,
  TrackingShare,
} from '@/types/api-models';
import { ApiError } from '@/utils/error';
import { formatFare } from '@/utils/format';

import { saveStoredOrderRating } from '../rated-orders-storage';
import type { RawOrderChatMessage } from './order-chat-socket';
import {
  mapFastApiOrder,
  mapFastApiSharedTracking,
  type RawOrderResponse,
  type RawSharedTrackingResponse,
  type RawTripTracking,
} from './order-mapper';

type PendingOrder = {
  input: string;
  key: string;
  data: Record<string, unknown>;
  walletSplitChanged?: boolean;
};

interface RawPaymentPreviewResponse {
  price_quote_id: string;
  currency?: string | null;
  total: string | number;
  wallet_balance: string | number;
  wallet_part: string | number;
  cash_part: string | number;
  payment_split_mode?: string | null;
}

interface RawOrderHistoryItem {
  from_status?: string | null;
  to_status: string;
  actor_type?: string | null;
  reason?: string | null;
  created_at: string;
}

interface RawGoodsClaim {
  id?: string | null;
  claim_number?: string | null;
  claim_type?: string | null;
  status?: string | null;
  description?: string | null;
  claimed_amount?: number | string | null;
  decided_amount?: number | string | null;
  decided_at?: string | null;
  photo_upload_ids?: (string | number)[] | null;
  created_at?: string | null;
}

interface RawOrderDocument {
  id: string;
  document_type: string;
  content_type?: string | null;
  size_bytes?: number | null;
  note?: string | null;
  created_at: string;
}

export type CommercialDocumentType =
  | 'EWAY_BILL'
  | 'COMMERCIAL_INVOICE'
  | 'DELIVERY_CHALLAN'
  | 'GOODS_PHOTO'
  | 'GOODS_INVOICE'
  | 'OTHER';

export interface OrderCommercialDocument extends OrderDocument {
  contentType: string;
  sizeBytes: number;
  note: string | null;
}

export interface UploadOrderDocumentInput {
  orderId: string;
  documentType: CommercialDocumentType;
  file: { uri: string; mimeType: string; fileName: string };
  note?: string;
}

export interface OrderInvoice {
  invoice_number: string;
  status: string;
  billing_name?: string;
  billing_address?: string;
  currency: string;
  discount_amount: string;
  total_amount: string;
  issued_at?: string;
}

interface RawOrdersPage {
  items?: RawOrderResponse[];
  next_cursor?: string | null;
}

interface RawChatResponse {
  items?: RawOrderChatMessage[];
  older_cursor?: string | null;
  chat_open?: boolean;
  unread_count?: number | null;
}

export interface ChatMessage {
  id: string;
  mine: boolean;
  body: string;
  createdAt: string;
  cursor?: string | null;
}

export interface ChatThread {
  messages: ChatMessage[];
  olderCursor: string | null;
  open: boolean;
  /** Messages from the driver you have not read yet. */
  unreadCount: number;
}

export function mapChatMessage(row: RawOrderChatMessage): ChatMessage {
  const mine =
    row.is_mine !== undefined
      ? Boolean(row.is_mine)
      : row.sender_role?.toUpperCase() === 'CUSTOMER';
  return {
    id: String(row.id),
    mine,
    body: String(row.body ?? ''),
    createdAt: String(row.created_at ?? ''),
    cursor: row.cursor ?? null,
  };
}

function mapGoodsClaim(row: RawGoodsClaim): GoodsClaim {
  const money = (v: unknown) => (v == null ? null : Number(v));
  return {
    id: row.id ? String(row.id) : undefined,
    number: String(row.claim_number ?? ''),
    type: row.claim_type === 'LOST' ? 'LOST' : 'DAMAGED',
    status: String(row.status ?? ''),
    description: row.description?.trim() || null,
    claimedAmount: money(row.claimed_amount),
    decidedAmount: money(row.decided_amount),
    decidedAt: row.decided_at ?? null,
    photoUploadIds: Array.isArray(row.photo_upload_ids) ? row.photo_upload_ids.map(String) : [],
    createdAt: String(row.created_at ?? ''),
  };
}

function mapOrderDocument(row: RawOrderDocument): OrderCommercialDocument {
  const note = row.note?.trim() || null;
  return {
    id: String(row.id),
    documentType: String(row.document_type),
    uploadId: '',
    referenceNumber: note,
    fileUrl: null,
    createdAt: String(row.created_at ?? ''),
    contentType: String(row.content_type ?? ''),
    sizeBytes: Number(row.size_bytes) || 0,
    note,
  };
}

export function newClientMessageId(): string {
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
    // Keep pending key when server outcome is genuinely ambiguous (408 / IDEMPOTENCY_IN_PROGRESS)
    // OR on 409 WALLET_SPLIT_CHANGED so re-confirmation reuses the same Idempotency-Key.
    if (
      error instanceof ApiError &&
      error.status === 409 &&
      error.code === 'WALLET_SPLIT_CHANGED'
    ) {
      storage.set(storageKey, JSON.stringify({ ...pending, walletSplitChanged: true }));
      throw error;
    }
    const keepPending =
      error instanceof ApiError &&
      (error.status === 408 || (error.status === 409 && error.code === 'IDEMPOTENCY_IN_PROGRESS'));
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
  'COUPON_EXPIRED',
  'COUPON_ALREADY_USED',
]);

const STALE_COUPON_CODES = new Set(['COUPON_EXPIRED', 'COUPON_ALREADY_USED']);
const TERMINAL_ORDER_STATUSES = new Set(['DELIVERED', 'CANCELLED', 'DELIVERY_FAILED']);

let creatingOrder = false;

/** An earlier booking with no order on the server after this long never went through. */
const PENDING_SETTLE_MS = 60_000;

function readPendingOrder(storageKey: string): PendingOrder | null {
  const saved = storage.getString(storageKey);
  if (!saved) return null;
  try {
    const parsed = JSON.parse(saved) as Partial<PendingOrder>;
    if (parsed && typeof parsed.input === 'string' && typeof parsed.key === 'string') {
      return parsed as PendingOrder;
    }
  } catch {}
  storage.remove(storageKey);
  return null;
}

/**
 * A different booking is waiting on an earlier attempt whose answer never came (no network, a
 * timeout). The customer's orders say how it ended: one created since that attempt means it went
 * through, so say so rather than book twice. None, and the attempt is over a minute old, means it
 * never landed: forget it and go on with the new booking. The earlier request is never re-sent
 * here, as that could book the old trip.
 */
async function settlePendingOrder(storageKey: string, pending: PendingOrder): Promise<void> {
  const startedAt = Number(pending.key.split('-')[0]);
  if (!Number.isFinite(startedAt)) {
    storage.remove(storageKey);
    return;
  }
  const res = await request<RawOrderResponse[] | RawOrdersPage>({ url: '/orders' });
  const orders = (Array.isArray(res) ? res : (res.items ?? [])).map((o) => mapFastApiOrder(o));
  // A few seconds of slack for the phone's clock against the server's.
  const placed = orders.find(
    (o) => o.status !== 'cancelled' && o.createdAt && Date.parse(o.createdAt) >= startedAt - 5_000,
  );
  if (placed) {
    storage.remove(storageKey);
    throw new ApiError(
      `Your earlier booking went through (#${placed.number}). Check Orders before booking again.`,
      'unknown',
      undefined,
      'PREVIOUS_BOOKING_PLACED',
    );
  }
  if (Date.now() - startedAt < PENDING_SETTLE_MS) {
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
  paymentPreview: async (
    priceQuoteId: string,
    signal?: AbortSignal,
  ): Promise<OrderPaymentPreview> => {
    const res = await request<RawPaymentPreviewResponse>({
      url: '/orders/payment-preview',
      params: { price_quote_id: priceQuoteId },
      signal,
    });
    const mode =
      res.payment_split_mode === 'wallet' || res.payment_split_mode === 'split'
        ? res.payment_split_mode
        : null;
    return {
      priceQuoteId: String(res.price_quote_id),
      currency: String(res.currency ?? 'INR'),
      total: Number(res.total) || 0,
      walletBalance: Number(res.wallet_balance) || 0,
      walletPart: Number(res.wallet_part) || 0,
      cashPart: Number(res.cash_part) || 0,
      paymentSplitMode: mode,
    };
  },

  create: async (input: CreateOrderInput): Promise<Order> => {
    if (creatingOrder)
      throw new ApiError('A booking is already being placed. Please wait.', 'unknown');
    creatingOrder = true;
    try {
      const user = getUser();
      if (!user?.id) throw new ApiError('Please sign in again before booking.', 'unknown');
      const storageKey = `pending_order:${user.id}`;
      const inputJson = JSON.stringify({
        ...input,
        quoteId: undefined,
        expectedTotal: undefined,
        expectedWalletPart: undefined,
      });
      const pending = readPendingOrder(storageKey);
      let forceRequote = false;
      let dropStaleCoupon = false;

      if (pending) {
        // Replay the original body after an ambiguous response. Only an explicit split rejection
        // confirms that changing the expected wallet amount under this key is safe.
        if (pending.input === inputJson) {
          const retryPending =
            pending.walletSplitChanged &&
            input.paymentMethod === 'WALLET' &&
            input.expectedWalletPart != null
              ? {
                  ...pending,
                  data: {
                    ...pending.data,
                    expected_wallet_part: input.expectedWalletPart.toFixed(2),
                  },
                  walletSplitChanged: false,
                }
              : pending;
          storage.set(storageKey, JSON.stringify(retryPending));
          try {
            return await submitPendingOrder(storageKey, retryPending, input);
          } catch (error) {
            if (error instanceof ApiError && error.code && STALE_QUOTE_CODES.has(error.code)) {
              forceRequote = true;
              dropStaleCoupon = STALE_COUPON_CODES.has(error.code);
            } else {
              throw error;
            }
          }
        } else if (pending.walletSplitChanged) {
          // A WALLET_SPLIT_CHANGED 409 never created an order; safe to clear if user changed method/trip.
          storage.remove(storageKey);
        } else {
          await settlePendingOrder(storageKey, pending);
        }
      }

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
        const [address] = await reverseGeocodeWithTimeout(stop.location).catch(
          (): LocationGeocodedAddress[] => [],
        );
        if (!address?.city || !address.region || !address.postalCode) {
          throw new ApiError(
            `Could not determine the city, state and postal code for "${stop.label}". Choose the location again.`,
            'unknown',
          );
        }
        return toStopPayload(stopType, stop, stop.contact, stop.location, address);
      };

      const stops = await Promise.all([
        toStop('PICKUP', input.pickup),
        ...(input.stops ?? []).map((stop) => toStop('DROP', stop)),
        toStop('DROP', input.drop),
      ]);

      const requote = async (withoutCoupon = false) => {
        const quote = await catalogApi.getQuote({
          pickup: input.pickup.location,
          drop: input.drop.location,
          via: (input.stops ?? []).flatMap((stop) => (stop.location ? [stop.location] : [])),
          couponCode: withoutCoupon ? null : input.couponCode,
          priority: input.priority,
        });
        const chosen = quote.options.find((o) => o.vehicleId === input.vehicleId);
        if (!chosen) throw new Error('This vehicle is no longer available. Choose another.');
        // A different wallet fare can change either side of the confirmed split.
        const nextTotal = chosen.breakdown.total;
        if (
          input.expectedTotal != null &&
          (nextTotal > input.expectedTotal ||
            (input.paymentMethod === 'WALLET' && nextTotal !== input.expectedTotal))
        ) {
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
            ...(input.paymentMethod === 'WALLET' && input.expectedWalletPart != null
              ? { expected_wallet_part: input.expectedWalletPart.toFixed(2) }
              : {}),
            items: [goodsItem],
            ...(input.billingGstin !== undefined ? { billing_gstin: input.billingGstin } : {}),
          },
        };
        storage.set(storageKey, JSON.stringify(next));
        return await submitPendingOrder(storageKey, next, input);
      };

      if (forceRequote || !input.quoteId) return await place(await requote(dropStaleCoupon));
      try {
        return await place(input.quoteId);
      } catch (error) {
        if (error instanceof ApiError && error.code && STALE_QUOTE_CODES.has(error.code)) {
          return await place(await requote(STALE_COUPON_CODES.has(error.code)));
        }
        throw error;
      }
    } finally {
      creatingOrder = false;
    }
  },

  list: async (signal?: AbortSignal): Promise<Order[]> =>
    (await ordersApi.listPage(null, signal, 100)).items,

  listPage: async (
    cursor: string | null,
    signal?: AbortSignal,
    limit?: number,
  ): Promise<{ items: Order[]; nextCursor: string | null }> => {
    const params: Record<string, string | number> = {};
    if (cursor) params.cursor = cursor;
    if (limit) params.limit = limit;
    const res = await request<RawOrderResponse[] | RawOrdersPage>({
      url: '/orders',
      params: Object.keys(params).length > 0 ? params : undefined,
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
    if (res.active_trip_id && !TERMINAL_ORDER_STATUSES.has(res.status)) {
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
    const res = await request<RawOrderResponse>({
      method: 'POST',
      url: `/orders/${id}/cancel`,
      data: { reason_code: reasonCode, reason_text: reasonText?.trim() || null },
    });
    return res?.stops ? mapFastApiOrder(res) : ordersApi.get(id);
  },

  rate: async (id: string, rating: number, comment?: string): Promise<Order> => {
    const trimmed = comment?.trim();
    await request<unknown>({
      method: 'POST',
      url: `/orders/${id}/rating`,
      data: trimmed ? { rating, comment: trimmed } : { rating },
    });
    saveStoredOrderRating(id, rating);
    return { ...(await ordersApi.get(id)), rating };
  },

  share: async ({ id, stopId }: { id: string; stopId?: string }): Promise<TrackingShare> => {
    const res = await request<{
      token: string;
      url: string;
      expires_at?: string;
      expiresAt?: string;
    }>({
      method: 'POST',
      url: `/orders/${id}/share`,
      data: stopId ? { stop_id: stopId } : {},
    });
    return {
      token: res.token,
      url: res.url,
      expiresAt: res.expires_at ?? res.expiresAt ?? '',
    };
  },

  invoice: (id: string, signal?: AbortSignal) =>
    request<OrderInvoice>({ url: `/orders/${id}/invoice`, signal }),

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
    const canPreview = await File.canPreview(file).catch(() => false);
    if (!canPreview) {
      throw new ApiError(
        'No PDF viewer is available on this device to open the invoice.',
        'unknown',
      );
    }
    try {
      await file.preview();
    } catch {
      throw new ApiError('Could not open the invoice PDF on this device.', 'unknown');
    }
  },

  getChat: async (
    id: string,
    signal?: AbortSignal,
    before?: string | null,
  ): Promise<ChatThread> => {
    const params: Record<string, string | number> = { limit: 50 };
    if (before) params.before = before;
    const res = await request<RawChatResponse>({
      url: `/orders/${id}/chat/messages`,
      params,
      signal,
    });
    const items = Array.isArray(res?.items) ? res.items : [];
    return {
      messages: items.map(mapChatMessage),
      olderCursor: res?.older_cursor ?? null,
      open: Boolean(res?.chat_open),
      unreadCount: Math.max(0, Number(res?.unread_count) || 0),
    };
  },

  sendChat: async ({
    id,
    body,
    clientMessageId,
  }: {
    id: string;
    body: string;
    clientMessageId?: string;
  }): Promise<ChatMessage> =>
    mapChatMessage(
      await request<RawOrderChatMessage>({
        method: 'POST',
        url: `/orders/${id}/chat/messages`,
        data: { body, client_message_id: clientMessageId ?? newClientMessageId() },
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

  getUploadSignedUrl: async (uploadId: string, signal?: AbortSignal): Promise<string> => {
    const res = await request<{ upload_id: string; url: string }>({
      url: `/uploads/${uploadId}`,
      signal,
    });
    return res.url;
  },

  listDocuments: async (
    orderId: string,
    signal?: AbortSignal,
  ): Promise<OrderCommercialDocument[]> => {
    const res = await request<RawOrderDocument[]>({
      url: `/orders/${orderId}/documents`,
      signal,
    });
    return (Array.isArray(res) ? res : []).map(mapOrderDocument);
  },

  uploadDocument: async (input: UploadOrderDocumentInput): Promise<OrderCommercialDocument> => {
    const form = new FormData();
    form.append('document_type', input.documentType);
    form.append('file', {
      uri: input.file.uri,
      name: input.file.fileName,
      type: input.file.mimeType,
    } as unknown as Blob);
    const note = input.note?.trim();
    if (note) form.append('note', note);
    const res = await request<RawOrderDocument>({
      method: 'POST',
      url: `/orders/${input.orderId}/documents`,
      data: form,
    });
    return mapOrderDocument(res);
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

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { useIsFocused } from '@/services/navigation';
import {
  ordersApi,
  type OrderCommercialDocument,
  type UploadOrderDocumentInput,
} from '@/features/orders/api/orders-api';
import type { CreateOrderInput, Order } from '@/types/api-models';

const ACTIVE_STATUSES = new Set<Order['status']>([
  'searching',
  'heading_to_pickup',
  'arrived_at_pickup',
  'pickup_complete',
  'arrived_at_drop',
  'awaiting_payment',
]);

const EXPIRED_SEARCH_GRACE_MS = 2 * 60_000;

export function isActiveOrder(order: Order): boolean {
  if (!ACTIVE_STATUSES.has(order.status)) return false;
  if (order.status === 'searching' && order.searchExpiresAt) {
    const expiresAt = Date.parse(order.searchExpiresAt);
    if (Number.isFinite(expiresAt) && Date.now() - expiresAt > EXPIRED_SEARCH_GRACE_MS) {
      return false;
    }
  }
  return true;
}

const ORDER_LIST_POLL_MS = 30_000;
const ORDER_PAYMENT_POLL_MS = 4_000;
const ORDER_SEARCHING_POLL_MS = 5_000;
// After the first round finds nobody, Ryno keeps re-offering the trip on its own until the search
// window ends, so the app only checks in now and then.
const ORDER_NO_DRIVER_POLL_MS = 30_000;
const ORDER_ON_TRIP_POLL_MS = 20_000;
const SHARED_TRACKING_POLL_MS = 15_000;

function orderPollMs(order: Order | undefined): number | false {
  if (!order || !isActiveOrder(order)) return false;
  if (order.status === 'awaiting_payment' || order.payment.prepaymentDue) {
    return ORDER_PAYMENT_POLL_MS;
  }
  if (order.tripId) return ORDER_ON_TRIP_POLL_MS;
  if (!order.noDriverFound) return ORDER_SEARCHING_POLL_MS;
  // Check again just after the search window closes, so the auto-cancel shows without a long wait.
  const untilExpiry = order.searchExpiresAt
    ? Date.parse(order.searchExpiresAt) - Date.now() + 2_000
    : Number.NaN;
  return untilExpiry > 0 ? Math.min(ORDER_NO_DRIVER_POLL_MS, untilExpiry) : ORDER_NO_DRIVER_POLL_MS;
}

export function useOrders() {
  return useQuery({
    queryKey: queryKeys.orders,
    queryFn: ({ signal }) => ordersApi.list(signal),
    subscribed: useIsFocused(),
    refetchInterval: (query) =>
      query.state.data?.some(isActiveOrder) ? ORDER_LIST_POLL_MS : false,
  });
}

export function useOrderHistory() {
  return useInfiniteQuery({
    queryKey: queryKeys.orderPages,
    queryFn: ({ pageParam, signal }) => ordersApi.listPage(pageParam, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    subscribed: useIsFocused(),
    refetchInterval: (query) =>
      query.state.data?.pages.some((page) => page.items.some(isActiveOrder))
        ? ORDER_LIST_POLL_MS
        : false,
  });
}

export function useOrder(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.order(id ?? ''),
    queryFn: ({ signal }) => ordersApi.get(id!, signal),
    enabled: Boolean(id),
    subscribed: useIsFocused(),
    refetchInterval: (query) => orderPollMs(query.state.data),
  });
}

function useCacheOrder() {
  const queryClient = useQueryClient();
  return (order: Order) => {
    queryClient.setQueryData(queryKeys.order(order.id), order);
    queryClient.setQueryData<Order[]>(queryKeys.orders, (list) =>
      list ? [order, ...list.filter((o) => o.id !== order.id)] : list,
    );
    queryClient.invalidateQueries({ queryKey: queryKeys.orders });
  };
}

export function useOrderPaymentPreview(priceQuoteId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.paymentPreview(priceQuoteId ?? ''),
    queryFn: ({ signal }) => ordersApi.paymentPreview(priceQuoteId!, signal),
    enabled: Boolean(priceQuoteId) && enabled,
    staleTime: 15_000,
    retry: false,
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  const cacheOrder = useCacheOrder();
  return useMutation({
    mutationFn: (input: CreateOrderInput) => ordersApi.create(input),
    onSuccess: (order) => {
      cacheOrder(order);
      void queryClient.invalidateQueries({ queryKey: queryKeys.wallet });
      void queryClient.invalidateQueries({ queryKey: queryKeys.walletBalance });
    },
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();
  const cacheOrder = useCacheOrder();
  return useMutation({
    mutationFn: ordersApi.cancel,
    onSuccess: (order) => {
      cacheOrder(order);
      void queryClient.invalidateQueries({ queryKey: queryKeys.wallet });
      void queryClient.invalidateQueries({ queryKey: queryKeys.walletBalance });
    },
  });
}

export function useRateOrder() {
  const cacheOrder = useCacheOrder();
  return useMutation({
    mutationFn: ({ id, rating, comment }: { id: string; rating: number; comment?: string }) =>
      ordersApi.rate(id, rating, comment),
    onSuccess: cacheOrder,
  });
}

export function useOpenInvoicePdf() {
  return useMutation({ mutationFn: (id: string) => ordersApi.openInvoicePdf(id) });
}

export function useAddTip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ordersApi.addTip,
    onSettled: (_data, _error, { id }) =>
      queryClient.invalidateQueries({ queryKey: queryKeys.order(id) }),
  });
}

export function useShareTracking() {
  return useMutation({
    mutationFn: (input: { id: string; stopId?: string }) => ordersApi.share(input),
  });
}

export function useSharedTracking(token: string | undefined) {
  return useQuery({
    queryKey: queryKeys.sharedTracking(token ?? ''),
    queryFn: ({ signal }) => ordersApi.getSharedTracking(token!, signal),
    enabled: Boolean(token),
    subscribed: useIsFocused(),
    refetchInterval: (query) =>
      query.state.data &&
      query.state.data.status !== 'delivered' &&
      query.state.data.status !== 'cancelled' &&
      query.state.data.status !== 'delivery_failed'
        ? SHARED_TRACKING_POLL_MS
        : false,
  });
}

export function useOrderInvoice(id: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.orderInvoice(id),
    queryFn: ({ signal }) => ordersApi.invoice(id, signal),
    enabled,
    retry: false,
  });
}

export function useGoodsClaim(orderId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.goodsClaim(orderId),
    queryFn: ({ signal }) => ordersApi.getGoodsClaim(orderId, signal),
    enabled,
  });
}

/** Short-lived signed URL for an uploaded photo (e.g. a goods claim photo). */
export function useUploadUrl(uploadId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.uploadUrl(uploadId ?? ''),
    queryFn: ({ signal }) => ordersApi.getUploadSignedUrl(uploadId!, signal),
    enabled: Boolean(uploadId),
    staleTime: 5 * 60_000,
    retry: 1,
  });
}

/** Commercial documents (e-Way Bill, Commercial Invoice, Delivery Challan, etc.) on an order. */
export function useOrderDocuments(orderId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.orderDocuments(orderId ?? ''),
    queryFn: ({ signal }) => ordersApi.listDocuments(orderId!, signal),
    enabled: Boolean(orderId) && enabled,
  });
}

export function useUploadOrderDocument(orderId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<UploadOrderDocumentInput, 'orderId'>) =>
      ordersApi.uploadDocument({ ...input, orderId }),
    onSuccess: (doc) => {
      queryClient.setQueryData<OrderCommercialDocument[]>(
        queryKeys.orderDocuments(orderId),
        (prev) => (prev ? [...prev, doc] : [doc]),
      );
    },
  });
}

/** The order's status steps, oldest first. */
export function useUploadClaimPhoto() {
  return useMutation({ mutationFn: ordersApi.uploadClaimPhoto });
}

export function useFileGoodsClaim() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ordersApi.fileGoodsClaim,
    onSuccess: (claim, input) =>
      queryClient.setQueryData(queryKeys.goodsClaim(input.orderId), claim),
  });
}

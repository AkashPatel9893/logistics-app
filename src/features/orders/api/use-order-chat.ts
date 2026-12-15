import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';

import { queryKeys } from '@/constants/query-keys';
import { useIsFocused } from '@/services/navigation';
import {
  mapChatMessage,
  ordersApi,
  type ChatMessage,
  type ChatThread,
} from '@/features/orders/api/orders-api';

import { subscribeToOrderChat, type OrderChatSocketEvent } from './order-chat-socket';

const CHAT_POLL_MS = 10_000;

function mergeMessages(existing: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();
  for (const m of existing) byId.set(m.id, m);
  for (const m of incoming) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => {
    const diff = Date.parse(a.createdAt) - Date.parse(b.createdAt);
    return Number.isFinite(diff) && diff !== 0 ? diff : a.id.localeCompare(b.id);
  });
}

function applyChatEvent(prev: ChatThread | undefined, event: OrderChatSocketEvent): ChatThread {
  if (event.type === 'snapshot') {
    const incoming = Array.isArray(event.items) ? event.items.map(mapChatMessage) : [];
    const hadEarlier = Boolean(prev && prev.messages.length > incoming.length);
    return {
      messages: hadEarlier && prev ? mergeMessages(prev.messages, incoming) : incoming,
      olderCursor: hadEarlier && prev ? prev.olderCursor : (event.older_cursor ?? null),
      open: Boolean(event.chat_open),
      unreadCount: Math.max(0, Number(event.unread_count) || 0),
    };
  }
  if (event.type === 'message') {
    const msg = mapChatMessage(event);
    const messages = prev
      ? prev.messages.some((m) => m.id === msg.id)
        ? prev.messages
        : [...prev.messages, msg]
      : [msg];
    const unreadDelta = !msg.mine && !prev?.messages.some((m) => m.id === msg.id) ? 1 : 0;
    return {
      messages,
      olderCursor: prev?.olderCursor ?? null,
      open: prev?.open ?? true,
      unreadCount: (prev?.unreadCount ?? 0) + unreadDelta,
    };
  }
  if (event.type === 'read') {
    if (!prev) {
      return { messages: [], olderCursor: null, open: true, unreadCount: 0 };
    }
    return event.reader_role?.toUpperCase() === 'CUSTOMER' ? { ...prev, unreadCount: 0 } : prev;
  }
  return {
    messages: prev?.messages ?? [],
    olderCursor: prev?.olderCursor ?? null,
    open: false,
    unreadCount: prev?.unreadCount ?? 0,
  };
}

/**
 * The order's chat over `WS /ws/orders/{orderId}/chat`, falling back to REST polling only while
 * the socket is disconnected and the chat is still open.
 */
export function useOrderChat(orderId: string | undefined, pollMs = CHAT_POLL_MS) {
  const isFocused = useIsFocused();
  const queryClient = useQueryClient();
  const [liveOrderId, setLiveOrderId] = useState<string | null>(null);
  const wsLive = Boolean(orderId && isFocused && liveOrderId === orderId);

  const query = useQuery({
    queryKey: queryKeys.orderChat(orderId ?? ''),
    queryFn: ({ signal }) => ordersApi.getChat(orderId!, signal),
    enabled: Boolean(orderId),
    subscribed: isFocused,
    refetchInterval: (q) => (q.state.data?.open === false || wsLive ? false : pollMs),
  });

  const isClosed = query.data?.open === false;

  useEffect(() => {
    if (!orderId || !isFocused || isClosed) return;
    const unsubscribe = subscribeToOrderChat(
      orderId,
      (event) => {
        queryClient.setQueryData<ChatThread>(queryKeys.orderChat(orderId), (prev) =>
          applyChatEvent(prev, event),
        );
      },
      (live) => setLiveOrderId(live ? orderId : null),
    );
    return () => {
      unsubscribe();
      setLiveOrderId(null);
    };
  }, [orderId, isFocused, isClosed, queryClient]);

  return query;
}

/** Loads the next older page via `?before=<older_cursor>` and prepends it to the thread cache. */
export function useLoadOlderChat(orderId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (before: string) => ordersApi.getChat(orderId, undefined, before),
    onSuccess: (older) => {
      queryClient.setQueryData<ChatThread>(queryKeys.orderChat(orderId), (prev) => {
        if (!prev) return older;
        return {
          ...prev,
          messages: mergeMessages(older.messages, prev.messages),
          olderCursor: older.olderCursor,
        };
      });
    },
  });
}

/** Tells the backend the chat was read up to a message, then clears the unread count here. */
export function useMarkChatRead(orderId: string) {
  const queryClient = useQueryClient();
  return useCallback(
    (messageId: string) => {
      ordersApi
        .markChatRead(orderId, messageId)
        .then(() =>
          queryClient.setQueryData<ChatThread>(queryKeys.orderChat(orderId), (thread) =>
            thread ? { ...thread, unreadCount: 0 } : thread,
          ),
        )
        .catch(() => undefined);
    },
    [orderId, queryClient],
  );
}

export function useSendChat(orderId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ body, clientMessageId }: { body: string; clientMessageId: string }) =>
      ordersApi.sendChat({ id: orderId, body, clientMessageId }),
    onSuccess: (message) => {
      queryClient.setQueryData<ChatThread>(queryKeys.orderChat(orderId), (thread) =>
        thread && !thread.messages.some((m) => m.id === message.id)
          ? { ...thread, messages: [...thread.messages, message] }
          : thread,
      );
    },
  });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useIsFocused } from 'expo-router';

import { type ChatThread, ordersApi } from '@/features/orders/api/orders-api';

import { queryKeys } from '@/constants/query-keys';

const CHAT_POLL_MS = 10_000;

/** The order's chat; `pollMs` sets how often it refreshes while shown (10 s on the chat screen). */
export function useOrderChat(orderId: string | undefined, pollMs = CHAT_POLL_MS) {
  return useQuery({
    queryKey: queryKeys.orderChat(orderId ?? ''),
    queryFn: ({ signal }) => ordersApi.getChat(orderId!, signal),
    enabled: Boolean(orderId),
    subscribed: useIsFocused(),
    refetchInterval: (query) => (query.state.data?.open === false ? false : pollMs),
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
    mutationFn: (body: string) => ordersApi.sendChat({ id: orderId, body }),
    onSuccess: (message) => {
      queryClient.setQueryData<ChatThread>(queryKeys.orderChat(orderId), (thread) =>
        thread && !thread.messages.some((m) => m.id === message.id)
          ? { ...thread, messages: [...thread.messages, message] }
          : thread,
      );
    },
  });
}

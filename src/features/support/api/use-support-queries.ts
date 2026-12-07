import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import { contentApi, mapMessage } from '@/features/support/api/content-api';
import { subscribeToSupportChat } from '@/services/realtime/support-chat-socket';
import type { SupportMessage } from '@/types/api-models';

import { queryKeys } from '@/constants/query-keys';

const STATIC_CONTENT_STALE_MS = 1000 * 60 * 60;

export function useSupportInfo() {
  return useQuery({
    queryKey: queryKeys.support,
    queryFn: ({ signal }) => contentApi.getSupport(signal),
    staleTime: STATIC_CONTENT_STALE_MS,
  });
}

export function useCreateSupportTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: contentApi.createTicket,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.supportTickets }),
  });
}

export function useSupportTickets() {
  return useQuery({
    queryKey: queryKeys.supportTickets,
    queryFn: ({ signal }) => contentApi.listTickets(signal),
  });
}

/** Only while the live socket is down (no WS_URL, offline, reconnecting). */
const TICKET_MESSAGES_FALLBACK_POLL_MS = 30_000;

/**
 * A ticket's messages: loaded over REST, then kept live over the support chat socket while the
 * screen is focused (snapshot replaces the list, "message" events append). Falls back to polling
 * every 30 s whenever the socket isn't connected.
 */
export function useTicketMessages(id: string | undefined) {
  const queryClient = useQueryClient();
  const isFocused = useIsFocused();
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    if (!id || !isFocused) return;
    const key = queryKeys.supportTicketMessages(id);
    const unsubscribe = subscribeToSupportChat(
      id,
      (event) => {
        if (event.type === 'snapshot' && Array.isArray(event.messages)) {
          queryClient.setQueryData<SupportMessage[]>(
            key,
            event.messages.filter((m) => !m.is_internal).map(mapMessage),
          );
        } else if (event.type === 'message' && !event.is_internal) {
          const message = mapMessage(event);
          queryClient.setQueryData<SupportMessage[]>(key, (list) =>
            list?.some((m) => m.id === message.id) ? list : [...(list ?? []), message],
          );
        } else if (event.type === 'chat_closed') {
          void queryClient.invalidateQueries({ queryKey: queryKeys.supportTickets, exact: true });
        }
      },
      setIsLive,
    );
    return () => {
      unsubscribe();
      setIsLive(false);
    };
  }, [id, isFocused, queryClient]);

  return useQuery({
    queryKey: queryKeys.supportTicketMessages(id ?? ''),
    queryFn: ({ signal }) => contentApi.getTicketMessages(id!, signal),
    enabled: Boolean(id),
    subscribed: isFocused,
    refetchInterval: isLive ? false : TICKET_MESSAGES_FALLBACK_POLL_MS,
  });
}

export function useReplyToTicket(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => contentApi.replyToTicket({ id, body }),
    onSuccess: (message) => {
      queryClient.setQueryData<SupportMessage[]>(queryKeys.supportTicketMessages(id), (list) =>
        list && !list.some((m) => m.id === message.id) ? [...list, message] : list,
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.supportTickets, exact: true });
    },
  });
}

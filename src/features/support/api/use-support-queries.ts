import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useIsFocused } from '@/services/navigation';

import { queryKeys } from '@/constants/query-keys';
import { contentApi, mapMessage } from '@/features/support/api/content-api';
import {
  mapSupportChat,
  mapSupportChatMessage,
  supportChatApi,
  type ChooseSupportChatTopicInput,
  type LiveSupportChat,
  type RaiseSupportChatTicketInput,
  type RawSupportChatMessage,
  type RawSupportChatResponse,
  type SendSupportChatMessageInput,
} from '@/features/support/api/support-chat-api';
import { subscribeAuthedSocket } from '@/services/realtime/authed-socket';
import { subscribeToSupportChat } from '@/services/realtime/support-chat-socket';
import type { SupportMessage } from '@/types/api-models';

import { isTicketDone } from '../ticket-status';

const STATIC_CONTENT_STALE_MS = 1000 * 60 * 60;

/** Only while the live socket is down (no WS_URL, offline, reconnecting) AND the chat is open. */
const TICKET_MESSAGES_FALLBACK_POLL_MS = 30_000;

type LiveSupportChatSocketEvent =
  | ({ type: 'snapshot' } & RawSupportChatResponse)
  | ({ type: 'message' } & RawSupportChatMessage)
  | { type: 'chat_closed' };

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

/**
 * A ticket's messages: loaded over REST, then kept live over the support chat socket while the
 * screen is focused (snapshot replaces the list, "message" events append). Falls back to polling
 * every 30 s only while the ticket is open and the socket isn't connected; stops immediately once
 * the ticket is closed/resolved or `chat_closed` arrives.
 */
export function useTicketMessages(id: string | undefined, closed = false) {
  const queryClient = useQueryClient();
  const isFocused = useIsFocused();
  const [isLive, setIsLive] = useState(false);
  const [socketClosed, setSocketClosed] = useState(false);
  const [trackedId, setTrackedId] = useState(id);
  const [prevClosed, setPrevClosed] = useState(closed);

  if (id !== trackedId) {
    setTrackedId(id);
    setSocketClosed(false);
  }
  if (closed !== prevClosed) {
    setPrevClosed(closed);
    if (!closed) setSocketClosed(false);
  }

  const isClosed = closed || socketClosed;

  useEffect(() => {
    if (!id || !isFocused || isClosed) return;
    const key = queryKeys.supportTicketMessages(id);
    const unsubscribe = subscribeToSupportChat(
      id,
      (event) => {
        if (event.type === 'snapshot') {
          if (Array.isArray(event.messages)) {
            queryClient.setQueryData<SupportMessage[]>(
              key,
              event.messages.filter((m) => !m.is_internal).map(mapMessage),
            );
          }
          if (event.status === 'CLOSED') {
            setSocketClosed(true);
          }
        } else if (event.type === 'message' && !event.is_internal) {
          const message = mapMessage(event);
          queryClient.setQueryData<SupportMessage[]>(key, (list) =>
            list?.some((m) => m.id === message.id) ? list : [...(list ?? []), message],
          );
        } else if (event.type === 'chat_closed') {
          setSocketClosed(true);
          void queryClient.invalidateQueries({ queryKey: queryKeys.supportTickets, exact: true });
        }
      },
      setIsLive,
    );
    return () => {
      unsubscribe();
      setIsLive(false);
    };
  }, [id, isFocused, isClosed, queryClient]);

  return useQuery({
    queryKey: queryKeys.supportTicketMessages(id ?? ''),
    queryFn: ({ signal }) => contentApi.getTicketMessages(id!, signal),
    enabled: Boolean(id),
    subscribed: isFocused,
    refetchInterval: isLive || isClosed ? false : TICKET_MESSAGES_FALLBACK_POLL_MS,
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

export function useOpenSupportChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderId?: string | null) => supportChatApi.openChat(orderId),
    onSuccess: (chat) => {
      queryClient.setQueryData<LiveSupportChat>(queryKeys.supportChat, chat);
      void queryClient.invalidateQueries({ queryKey: queryKeys.supportTickets, exact: true });
    },
  });
}

/**
 * Live 24×7 support chat session: syncs via `/ws/support/chats/{ticketId}` while open and focused,
 * falls back to 30 s REST polling only while open and disconnected, and stops both permanently once
 * `chat_closed` arrives or status becomes RESOLVED/CLOSED.
 */
export function useSupportChatSession(ticketId: string | undefined) {
  const queryClient = useQueryClient();
  const isFocused = useIsFocused();
  const [isLive, setIsLive] = useState(false);
  const [socketClosed, setSocketClosed] = useState(false);
  const validTicketId = ticketId && ticketId !== 'null' ? ticketId : undefined;
  const [trackedId, setTrackedId] = useState(validTicketId);

  if (validTicketId !== trackedId) {
    setTrackedId(validTicketId);
    setSocketClosed(false);
  }

  const query = useQuery({
    queryKey: queryKeys.supportChat,
    queryFn: ({ signal }) => supportChatApi.getChat(validTicketId!, signal),
    enabled: Boolean(validTicketId),
    subscribed: isFocused,
    refetchInterval: (q) => {
      const data = q.state.data;
      const status = data?.status;
      if (
        !validTicketId ||
        isLive ||
        socketClosed ||
        data?.id === null ||
        status === 'DRAFT' ||
        (status && isTicketDone(status))
      ) {
        return false;
      }
      return TICKET_MESSAGES_FALLBACK_POLL_MS;
    },
  });

  const isClosed = socketClosed || Boolean(query.data && isTicketDone(query.data.status));

  useEffect(() => {
    if (!validTicketId || !isFocused || isClosed) return;
    const unsubscribe = subscribeAuthedSocket<LiveSupportChatSocketEvent>(
      `/support/chats/${validTicketId}`,
      {
        onEvent: (event) => {
          if (event.type === 'snapshot') {
            const next = mapSupportChat(event);
            queryClient.setQueryData<LiveSupportChat>(queryKeys.supportChat, next);
            if (isTicketDone(next.status)) setSocketClosed(true);
          } else if (event.type === 'message' && !event.is_internal) {
            const message = mapSupportChatMessage(event);
            queryClient.setQueryData<LiveSupportChat>(queryKeys.supportChat, (prev) => {
              if (!prev) return prev;
              const exists = message.id !== null && prev.messages.some((m) => m.id === message.id);
              const messages = exists ? prev.messages : [...prev.messages, message];
              const agentJoined = prev.agentJoined || message.sender === 'AGENT';
              return { ...prev, agentJoined, messages };
            });
            if (message.sender === 'AGENT' || message.sender === 'SYSTEM') {
              void queryClient.invalidateQueries({ queryKey: queryKeys.supportChat, exact: true });
            }
          } else if (event.type === 'chat_closed') {
            setSocketClosed(true);
            queryClient.setQueryData<LiveSupportChat>(queryKeys.supportChat, (prev) =>
              prev
                ? {
                    ...prev,
                    status: isTicketDone(prev.status) ? prev.status : 'RESOLVED',
                    handoffAvailable: false,
                    closedAt: prev.closedAt ?? new Date().toISOString(),
                  }
                : prev,
            );
            void queryClient.invalidateQueries({ queryKey: queryKeys.supportTickets, exact: true });
          }
        },
        onLiveChange: setIsLive,
        isFinal: (event) =>
          event.type === 'chat_closed' ||
          (event.type === 'snapshot' && Boolean(event.status && isTicketDone(event.status))),
        onFinal: () => setSocketClosed(true),
      },
    );
    return () => {
      unsubscribe();
      setIsLive(false);
    };
  }, [validTicketId, isFocused, isClosed, queryClient]);

  return { ...query, isLive, isClosed };
}

export function useSendSupportChatMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: SendSupportChatMessageInput) => {
      if (!input.ticketId) {
        const chat = await supportChatApi.startWithMessage({
          body: input.body,
          clientMessageId: input.clientMessageId,
          orderId: input.orderId,
        });
        return { kind: 'chat' as const, chat };
      }
      const message = await supportChatApi.sendMessage({
        ticketId: input.ticketId,
        body: input.body,
        clientMessageId: input.clientMessageId,
      });
      return { kind: 'message' as const, message };
    },
    onSuccess: (result) => {
      if (result.kind === 'chat') {
        queryClient.setQueryData<LiveSupportChat>(queryKeys.supportChat, result.chat);
        void queryClient.invalidateQueries({ queryKey: queryKeys.supportTickets, exact: true });
        return;
      }
      const { message } = result;
      queryClient.setQueryData<LiveSupportChat>(queryKeys.supportChat, (prev) => {
        if (!prev) return prev;
        if (message.id !== null && prev.messages.some((m) => m.id === message.id)) return prev;
        return { ...prev, messages: [...prev.messages, message] };
      });
      // Refetch authoritative chat state so any immediate bot nudge message/actions appear even without WS.
      void queryClient.invalidateQueries({ queryKey: queryKeys.supportChat, exact: true });
    },
  });
}

export function useChooseSupportChatTopic() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ChooseSupportChatTopicInput) =>
      input.ticketId
        ? supportChatApi.chooseTopic({ ticketId: input.ticketId, code: input.code })
        : supportChatApi.startWithTopic({ code: input.code, orderId: input.orderId }),
    onSuccess: (chat, variables) => {
      queryClient.setQueryData<LiveSupportChat>(queryKeys.supportChat, chat);
      if (!variables.ticketId) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.supportTickets, exact: true });
      }
    },
  });
}

export function useHandoffSupportChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ticketId: string) => supportChatApi.requestHandoff(ticketId),
    onSuccess: (chat) => {
      queryClient.setQueryData<LiveSupportChat>(queryKeys.supportChat, chat);
      void queryClient.invalidateQueries({ queryKey: queryKeys.supportTickets, exact: true });
    },
  });
}

export function useRaiseSupportChatTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: RaiseSupportChatTicketInput) => supportChatApi.raiseTicket(input),
    onSuccess: (chat) => {
      queryClient.setQueryData<LiveSupportChat>(queryKeys.supportChat, chat);
      void queryClient.invalidateQueries({ queryKey: queryKeys.supportTickets, exact: true });
    },
  });
}

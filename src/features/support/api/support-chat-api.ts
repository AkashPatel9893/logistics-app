import { request } from '@/services/api/client';
import type {
  SupportCategory,
  SupportChatAction,
  SupportChatMessage,
  SupportLiveHours,
} from '@/types/api-models';

import type { LiveSupportChat } from '../support-chat-types';
import { isTicketDone } from '../ticket-status';

export type { LiveSupportChat };

export interface RawSupportChatAction {
  type?: string | null;
  label?: string | null;
  code?: string | null;
}

export interface RawSupportChatMessage {
  id?: string | number | null;
  sender_type?: string | null;
  message?: string | null;
  is_internal?: boolean;
  created_at?: string | null;
  actions?: RawSupportChatAction[] | null;
  client_message_id?: string | null;
}

export interface RawSupportChatResponse {
  id?: string | number | null;
  ticket_number?: string | null;
  channel?: string | null;
  status?: string | null;
  order_id?: string | number | null;
  handed_off?: boolean;
  agent_joined?: boolean;
  live_hours_open?: boolean;
  live_hours?: string | null;
  messages?: RawSupportChatMessage[] | null;
}

export interface SendSupportChatMessageInput {
  ticketId: string | null;
  orderId?: string | null;
  body: string;
  clientMessageId: string;
}

export interface ChooseSupportChatTopicInput {
  ticketId: string | null;
  orderId?: string | null;
  code: string;
}

export interface RaiseSupportChatTicketInput {
  ticketId: string;
  category: SupportCategory;
  subject: string;
  description: string;
}

export function createClientMessageId(): string {
  const rand = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  return `sc_${Date.now().toString(36)}_${rand}`;
}

function mapChatAction(raw: RawSupportChatAction): SupportChatAction | null {
  const type = typeof raw.type === 'string' ? raw.type.trim() : '';
  const label = typeof raw.label === 'string' ? raw.label.trim() : '';
  if (!type || !label) return null;
  const code = typeof raw.code === 'string' && raw.code.trim() ? raw.code.trim() : null;
  return {
    type,
    label,
    ...(code ? { payload: { code } } : {}),
  };
}

export function mapSupportChatMessage(row: RawSupportChatMessage): SupportChatMessage {
  const rawActions = Array.isArray(row.actions) ? row.actions : [];
  const actions = rawActions
    .map(mapChatAction)
    .filter((item): item is SupportChatAction => item !== null);
  return {
    id: row.id != null ? String(row.id) : null,
    sender: String(row.sender_type ?? ''),
    body: String(row.message ?? ''),
    actions,
    createdAt: String(row.created_at ?? ''),
  };
}

function mapLiveHours(isOpen: boolean, label: string): SupportLiveHours {
  const parts = label ? label.split(/\s*[-–]\s*/).map((part) => part.trim()) : [];
  return {
    isOpen,
    timezone: 'Asia/Kolkata',
    opensAt: parts[0] || null,
    closesAt: parts[1] || null,
    message: label || null,
  };
}

export function mapSupportChat(row: RawSupportChatResponse): LiveSupportChat {
  const id = row.id != null ? String(row.id) : null;
  const status = String(row.status ?? (id === null ? 'DRAFT' : 'OPEN'));
  const isDraft = id === null || status === 'DRAFT';
  const channel: 'LIVE_CHAT' | 'TICKET' = row.channel === 'TICKET' ? 'TICKET' : 'LIVE_CHAT';
  const handedOff = Boolean(row.handed_off);
  const agentJoined = Boolean(row.agent_joined);
  const liveHoursOpen = Boolean(row.live_hours_open);
  const liveHoursLabel = String(row.live_hours ?? '').trim();
  const messages = (Array.isArray(row.messages) ? row.messages : [])
    .filter((msg) => !msg.is_internal)
    .map(mapSupportChatMessage);
  const done = isTicketDone(status);

  return {
    id,
    ticketNumber: String(row.ticket_number ?? ''),
    channel,
    status,
    orderId: row.order_id != null ? String(row.order_id) : null,
    handedOff,
    agentJoined,
    handoffAvailable:
      !isDraft && liveHoursOpen && channel === 'LIVE_CHAT' && !handedOff && !agentJoined && !done,
    queuePosition: null,
    liveHours: mapLiveHours(liveHoursOpen, liveHoursLabel),
    liveHoursLabel,
    messages,
    createdAt: messages[0]?.createdAt ?? '',
    closedAt: done ? (messages.at(-1)?.createdAt ?? '') : null,
  };
}

export const supportChatApi = {
  openChat: async (orderId?: string | null): Promise<LiveSupportChat> =>
    mapSupportChat(
      await request<RawSupportChatResponse>({
        method: 'POST',
        url: '/support/chats',
        data: { order_id: orderId ?? null },
      }),
    ),

  getChat: async (ticketId: string, signal?: AbortSignal): Promise<LiveSupportChat> =>
    mapSupportChat(
      await request<RawSupportChatResponse>({
        url: `/support/chats/${ticketId}`,
        signal,
      }),
    ),

  startWithMessage: async ({
    body,
    clientMessageId,
    orderId,
  }: {
    body: string;
    clientMessageId: string;
    orderId?: string | null;
  }): Promise<LiveSupportChat> =>
    mapSupportChat(
      await request<RawSupportChatResponse>({
        method: 'POST',
        url: '/support/chats/messages',
        data: {
          body,
          client_message_id: clientMessageId,
          ...(orderId ? { order_id: orderId } : {}),
        },
      }),
    ),

  sendMessage: async ({
    ticketId,
    body,
    clientMessageId,
  }: {
    ticketId: string;
    body: string;
    clientMessageId: string;
  }): Promise<SupportChatMessage> =>
    mapSupportChatMessage(
      await request<RawSupportChatMessage>({
        method: 'POST',
        url: `/support/chats/${ticketId}/messages`,
        data: {
          body,
          client_message_id: clientMessageId,
        },
      }),
    ),

  startWithTopic: async ({
    code,
    orderId,
  }: {
    code: string;
    orderId?: string | null;
  }): Promise<LiveSupportChat> =>
    mapSupportChat(
      await request<RawSupportChatResponse>({
        method: 'POST',
        url: `/support/chats/topics/${encodeURIComponent(code)}`,
        data: orderId ? { order_id: orderId } : {},
      }),
    ),

  chooseTopic: async ({
    ticketId,
    code,
  }: {
    ticketId: string;
    code: string;
  }): Promise<LiveSupportChat> =>
    mapSupportChat(
      await request<RawSupportChatResponse>({
        method: 'POST',
        url: `/support/chats/${ticketId}/topics/${encodeURIComponent(code)}`,
      }),
    ),

  requestHandoff: async (ticketId: string): Promise<LiveSupportChat> =>
    mapSupportChat(
      await request<RawSupportChatResponse>({
        method: 'POST',
        url: `/support/chats/${ticketId}/handoff`,
      }),
    ),

  raiseTicket: async ({
    ticketId,
    category,
    subject,
    description,
  }: RaiseSupportChatTicketInput): Promise<LiveSupportChat> =>
    mapSupportChat(
      await request<RawSupportChatResponse>({
        method: 'POST',
        url: `/support/chats/${ticketId}/ticket`,
        data: {
          category,
          subject,
          description,
        },
      }),
    ),
};

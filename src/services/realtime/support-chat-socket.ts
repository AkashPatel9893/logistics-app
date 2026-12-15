import { subscribeAuthedSocket } from './authed-socket';

/** A message as the support socket sends it (same fields as the REST messages). */
export interface RawSupportChatMessage {
  id: string;
  sender_type?: string | null;
  message?: string | null;
  created_at?: string | null;
  is_internal?: boolean;
}

export type SupportChatSocketEvent =
  | { type: 'snapshot'; status?: string; messages?: RawSupportChatMessage[] }
  | ({ type: 'message' } & RawSupportChatMessage)
  | { type: 'chat_closed' };

/**
 * Live messages of one support ticket or live chat: `/support/chats/{ticketId}` sends a snapshot
 * after auth, then "message" events, and "chat_closed" at the end. Returns unsubscribe.
 */
export function subscribeToSupportChat(
  ticketId: string,
  onEvent: (event: SupportChatSocketEvent) => void,
  onLiveChange?: (live: boolean) => void,
): () => void {
  return subscribeAuthedSocket<SupportChatSocketEvent>(`/support/chats/${ticketId}`, {
    onEvent,
    onLiveChange,
    isFinal: (event) => event.type === 'chat_closed',
  });
}

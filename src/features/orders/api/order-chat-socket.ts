import { subscribeAuthedSocket } from '@/services/realtime/authed-socket';

export interface RawOrderChatMessage {
  id: string | number;
  sender_role?: string | null;
  is_mine?: boolean;
  body?: string | null;
  client_message_id?: string | null;
  created_at?: string | null;
  cursor?: string | null;
}

export type OrderChatSocketEvent =
  | {
      type: 'snapshot';
      items?: RawOrderChatMessage[];
      older_cursor?: string | null;
      chat_open?: boolean;
      unread_count?: number | null;
    }
  | ({ type: 'message' } & RawOrderChatMessage)
  | { type: 'read'; reader_role?: string | null; up_to?: string | null }
  | { type: 'chat_closed' };

/**
 * Live messages for one order's customer-driver chat (`WS /ws/orders/{orderId}/chat`).
 * Sends a snapshot after auth, then `message` / `read` events, and a final `chat_closed`.
 */
export function subscribeToOrderChat(
  orderId: string,
  onEvent: (event: OrderChatSocketEvent) => void,
  onLiveChange?: (live: boolean) => void,
): () => void {
  return subscribeAuthedSocket<OrderChatSocketEvent>(`/orders/${orderId}/chat`, {
    onEvent,
    onLiveChange,
    isFinal: (event) => event.type === 'chat_closed',
  });
}

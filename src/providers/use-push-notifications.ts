import { useEffect, useRef } from 'react';

import { useRouter } from '@/services/navigation';
import {
  clearLastNotificationResponse,
  configureNotifications,
  useLastNotificationResponse,
  type NotificationResponse,
} from '@/services/notifications/push';

// Register foreground presentation handler at module load so notifications arriving before mount aren't dropped.
void configureNotifications();

function strField(data: Record<string, unknown> | undefined, key: string): string | null {
  const value = data?.[key];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

export function usePushNotifications(): void {
  const router = useRouter();
  const lastResponse = useLastNotificationResponse();
  const handledIdRef = useRef<string | null>(null);

  useEffect(() => {
    const response: NotificationResponse | null = lastResponse ?? null;
    if (!response) return;

    const id = response.notification.request.identifier;
    if (id && handledIdRef.current === id) return;
    handledIdRef.current = id;

    try {
      const raw = response.notification.request.content.data;
      const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : undefined;
      if (!data) return;

      const ticketId = strField(data, 'ticket_id');
      if (ticketId) {
        router.push({ pathname: '/support-ticket', params: { ticketId } });
        return;
      }

      const supportChatId = strField(data, 'chat_id') ?? strField(data, 'support_chat_id');
      if (supportChatId) {
        router.push('/support-chat');
        return;
      }

      const orderId = strField(data, 'order_id');
      if (!orderId) return;

      const type = (strField(data, 'type') ?? '').toUpperCase();
      const messageId = strField(data, 'message_id');
      if (type === 'CHAT_MESSAGE' || type === 'ORDER_CHAT' || messageId) {
        router.push({ pathname: '/order-chat', params: { orderId } });
        return;
      }

      router.push({ pathname: '/order-tracking', params: { orderId } });
    } finally {
      clearLastNotificationResponse();
    }
  }, [lastResponse, router]);
}

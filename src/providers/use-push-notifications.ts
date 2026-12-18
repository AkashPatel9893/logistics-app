import { useCallback, useEffect, useRef } from 'react';

import { authApi } from '@/services/api/auth';
import { AppState } from '@/services/native/native';
import { useRouter } from '@/services/navigation';
import {
  clearLastNotificationResponse,
  configureNotifications,
  getDevicePushToken,
  subscribeToFcmNotificationOpens,
  subscribeToForegroundFcmMessages,
  subscribeToPushTokenRefresh,
  useLastNotificationResponse,
  type NotificationResponse,
} from '@/services/notifications/push';
import { useAuthStore } from '@/store/auth-store';

// Register foreground presentation handler at module load so notifications arriving before mount aren't dropped.
void configureNotifications();

function strField(data: Record<string, unknown> | undefined, key: string): string | null {
  const value = data?.[key];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

export function usePushNotifications(): void {
  const router = useRouter();
  const status = useAuthStore((s) => s.status);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const lastResponse = useLastNotificationResponse();
  const handledIdRef = useRef<string | null>(null);
  const lastSyncedRef = useRef<{ userId: string | null; token: string } | null>(null);
  const inFlightTokenRef = useRef<string | null>(null);

  const navigateFromNotificationData = useCallback(
    (id: string | null, data: Record<string, unknown> | undefined) => {
      if (id && handledIdRef.current === id) return;
      if (id) handledIdRef.current = id;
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
    },
    [router],
  );

  // Bridge foreground FCM messages into expo-notifications banners and handle FCM background/quit taps.
  useEffect(() => {
    const unsubscribeForeground = subscribeToForegroundFcmMessages();
    const unsubscribeOpens = subscribeToFcmNotificationOpens((id, data) => {
      navigateFromNotificationData(id, data);
    });
    return () => {
      unsubscribeForeground();
      unsubscribeOpens();
    };
  }, [navigateFromNotificationData]);

  // Handle expo-notifications tap responses (including bridged foreground FCM banners).
  useEffect(() => {
    const response: NotificationResponse | null = lastResponse ?? null;
    if (!response) return;

    try {
      const id = response.notification.request.identifier || null;
      const raw = response.notification.request.content.data;
      const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : undefined;
      navigateFromNotificationData(id, data);
    } finally {
      clearLastNotificationResponse();
    }
  }, [lastResponse, navigateFromNotificationData]);

  // Sync the device's FCM token with PUT /auth/device while signed in, on token rotation, and on foreground return.
  useEffect(() => {
    if (status !== 'signIn') {
      lastSyncedRef.current = null;
      inFlightTokenRef.current = null;
      return;
    }

    let active = true;

    const syncToken = async (token: string | null) => {
      if (!active || !token) return;
      if (lastSyncedRef.current?.userId === userId && lastSyncedRef.current.token === token) {
        return;
      }
      if (inFlightTokenRef.current === token) return;
      inFlightTokenRef.current = token;
      try {
        await authApi.registerDevice(token);
        if (active) {
          lastSyncedRef.current = { userId, token };
        }
      } catch {
        // Retry naturally on next foreground return or token refresh.
      } finally {
        if (inFlightTokenRef.current === token) {
          inFlightTokenRef.current = null;
        }
      }
    };

    void getDevicePushToken({ requestPermission: true }).then((token) => syncToken(token));

    const unsubscribeRefresh = subscribeToPushTokenRefresh((refreshedToken) => {
      void syncToken(refreshedToken);
    });

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void getDevicePushToken().then((token) => syncToken(token));
      }
    });

    return () => {
      active = false;
      unsubscribeRefresh();
      appStateSub.remove();
    };
  }, [status, userId]);
}

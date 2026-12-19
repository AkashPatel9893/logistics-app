import { useCallback, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { STORAGE_KEYS } from '@/constants/storage-keys';
import { preferencesApi } from '@/features/account/api/preferences-api';
import { authApi } from '@/services/api/auth';
import { request } from '@/services/api/client';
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
import { kvStorage } from '@/services/storage';
import { useAuthStore } from '@/store/auth-store';

// Register foreground presentation handler at module load so notifications arriving before mount aren't dropped.
void configureNotifications();

function strField(data: Record<string, unknown> | undefined, key: string): string | null {
  const value = data?.[key];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

export function usePushNotifications(): void {
  const router = useRouter();
  const queryClient = useQueryClient();
  const status = useAuthStore((s) => s.status);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const isOnboarded = useAuthStore((s) => s.user?.isOnboarded === true);
  const lastResponse = useLastNotificationResponse();
  const handledIdRef = useRef<string | null>(null);
  const lastSyncedRef = useRef<{ userId: string | null; token: string | null } | null>(null);
  const inFlightRef = useRef<string | null>(null);

  const prefsQuery = useQuery({
    queryKey: queryKeys.preferences,
    queryFn: ({ signal }) => preferencesApi.get(signal),
    enabled: status === 'signIn' && isOnboarded,
    staleTime: 60_000,
    retry: false,
  });

  const pushEnabled = prefsQuery.data?.pushEnabled ?? true;
  const prefsReady = !isOnboarded || !prefsQuery.isPending;

  const navigateFromNotificationData = useCallback(
    (id: string | null, data: Record<string, unknown> | undefined) => {
      if (id && handledIdRef.current === id) return;
      if (id) handledIdRef.current = id;
      if (!data) return;

      const type = (strField(data, 'type') ?? '').toUpperCase();
      if (type === 'CUSTOMER_BOOKING_BLOCKED') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.me });
        router.push('/support');
        return;
      }

      const channel = (strField(data, 'channel') ?? '').toUpperCase();
      const ticketId = strField(data, 'ticket_id');
      const supportChatId = strField(data, 'chat_id') ?? strField(data, 'support_chat_id');

      if (type === 'SUPPORT_REPLY') {
        if (channel === 'LIVE_CHAT' || supportChatId) {
          router.push('/support-chat');
          return;
        }
        if (channel === 'TICKET' && ticketId) {
          router.push({ pathname: '/support-ticket', params: { ticketId } });
          return;
        }
        if (ticketId) {
          const cached = queryClient.getQueryData<{ id?: string | null; channel?: string }>(
            queryKeys.supportChat,
          );
          if (cached?.id === ticketId) {
            if (cached.channel === 'TICKET') {
              router.push({ pathname: '/support-ticket', params: { ticketId } });
            } else {
              router.push('/support-chat');
            }
            return;
          }
          void request<{ channel?: string | null }>({
            url: `/support/chats/${ticketId}`,
            timeout: 4_000,
          })
            .then((chat) => {
              if (chat?.channel === 'LIVE_CHAT') {
                router.push('/support-chat');
              } else {
                router.push({ pathname: '/support-ticket', params: { ticketId } });
              }
            })
            .catch(() => {
              router.push({ pathname: '/support-ticket', params: { ticketId } });
            });
          return;
        }
        router.push('/support-chat');
        return;
      }

      if (ticketId) {
        router.push({ pathname: '/support-ticket', params: { ticketId } });
        return;
      }

      if (supportChatId) {
        router.push('/support-chat');
        return;
      }

      const orderId = strField(data, 'order_id');
      if (!orderId) return;

      const messageId = strField(data, 'message_id');
      if (type === 'CHAT_MESSAGE' || type === 'ORDER_CHAT' || messageId) {
        router.push({ pathname: '/order-chat', params: { orderId } });
        return;
      }

      router.push({ pathname: '/order-tracking', params: { orderId } });
    },
    [queryClient, router],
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

  // Sync the device's FCM token with PUT /auth/device while signed in, respecting pushEnabled
  // preference and clearing push_token: null when disabled or OS permission is revoked.
  useEffect(() => {
    if (status !== 'signIn') {
      lastSyncedRef.current = null;
      inFlightRef.current = null;
      return;
    }
    if (!prefsReady) return;

    let active = true;

    const wasRegistered = () =>
      Boolean(
        lastSyncedRef.current?.token ||
        (userId && kvStorage.getString(STORAGE_KEYS.PUSH_TOKEN_REGISTERED_USER) === userId),
      );

    const syncToken = async (token: string | null) => {
      if (!active) return;
      const effectiveToken = pushEnabled ? token : null;
      if (effectiveToken === null && !wasRegistered()) return;

      const syncKey = effectiveToken ?? '__CLEAR__';
      if (
        lastSyncedRef.current?.userId === userId &&
        lastSyncedRef.current.token === effectiveToken
      ) {
        return;
      }
      if (inFlightRef.current === syncKey) return;
      inFlightRef.current = syncKey;
      try {
        await authApi.registerDevice(effectiveToken);
        if (active) {
          lastSyncedRef.current = { userId, token: effectiveToken };
          if (effectiveToken && userId) {
            kvStorage.setString(STORAGE_KEYS.PUSH_TOKEN_REGISTERED_USER, userId);
          } else {
            kvStorage.delete(STORAGE_KEYS.PUSH_TOKEN_REGISTERED_USER);
          }
        }
      } catch {
        // Retry naturally on next foreground return or token refresh.
      } finally {
        if (inFlightRef.current === syncKey) {
          inFlightRef.current = null;
        }
      }
    };

    if (!pushEnabled) {
      void syncToken(null);
      return () => {
        active = false;
      };
    }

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
  }, [status, userId, pushEnabled, prefsReady]);
}

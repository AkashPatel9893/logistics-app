import {
  AuthorizationStatus,
  getInitialNotification,
  getMessaging,
  getToken as getFcmToken,
  isDeviceRegisteredForRemoteMessages,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  registerDeviceForRemoteMessages,
  requestPermission as requestFcmPermission,
  type Messaging,
  type RemoteMessage,
} from '@react-native-firebase/messaging';
import {
  AndroidImportance,
  clearLastNotificationResponse as clearLastExpoNotificationResponse,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  useLastNotificationResponse,
  type NotificationResponse,
} from 'expo-notifications';

import { Platform } from '@/services/native/native';

export { useLastNotificationResponse, type NotificationResponse };

export const TRIP_UPDATES_CHANNEL_ID = 'trip-updates';
const MAX_PUSH_TOKEN_LENGTH = 512;

function getMessagingSafe(): Messaging | null {
  try {
    return getMessaging();
  } catch {
    return null;
  }
}

function normalizeToken(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_PUSH_TOKEN_LENGTH) return null;
  return trimmed;
}

function extractMessageData(message: RemoteMessage | null): Record<string, unknown> | null {
  const data = message?.data;
  if (!data || typeof data !== 'object') return null;
  return data;
}

export function clearLastNotificationResponse(): void {
  try {
    clearLastExpoNotificationResponse();
  } catch {}
}

export async function configureNotifications(): Promise<void> {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(TRIP_UPDATES_CHANNEL_ID, {
      name: 'Trip updates',
      importance: AndroidImportance.HIGH,
    }).catch(() => undefined);
  }
}

export async function hasPushPermission(): Promise<boolean> {
  const permission = await getPermissionsAsync().catch(() => null);
  return permission?.granted === true;
}

export async function requestPushPermission(): Promise<boolean> {
  const current = await getPermissionsAsync().catch(() => null);
  if (current?.granted) return true;
  if (current && !current.canAskAgain) return false;

  if (Platform.OS === 'ios') {
    const messaging = getMessagingSafe();
    if (messaging) {
      try {
        const status = await requestFcmPermission(messaging);
        return (
          status === AuthorizationStatus.AUTHORIZED || status === AuthorizationStatus.PROVISIONAL
        );
      } catch {
        // Fall back to expo-notifications below when native RNFB is unavailable.
      }
    }
  }

  const answer = await requestPermissionsAsync().catch(() => null);
  return answer?.granted === true;
}

export async function getDevicePushToken(options?: {
  requestPermission?: boolean;
}): Promise<string | null> {
  const granted = options?.requestPermission
    ? await requestPushPermission()
    : await hasPushPermission();
  if (!granted) return null;

  const messaging = getMessagingSafe();
  if (!messaging) return null;

  try {
    if (Platform.OS === 'ios' && !isDeviceRegisteredForRemoteMessages(messaging)) {
      await registerDeviceForRemoteMessages(messaging);
    }
    const token = await getFcmToken(messaging);
    return normalizeToken(token);
  } catch {
    return null;
  }
}

export function subscribeToPushTokenRefresh(onToken: (token: string) => void): () => void {
  const messaging = getMessagingSafe();
  if (!messaging) return () => {};
  try {
    return onTokenRefresh(messaging, (rawToken) => {
      const token = normalizeToken(rawToken);
      if (token) onToken(token);
    });
  } catch {
    return () => {};
  }
}

export function subscribeToForegroundFcmMessages(): () => void {
  const messaging = getMessagingSafe();
  if (!messaging) return () => {};
  try {
    return onMessage(messaging, (message) => {
      const title = message.notification?.title ?? undefined;
      const body = message.notification?.body ?? undefined;
      if (!title && !body) return;
      const data = extractMessageData(message) ?? undefined;
      void scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: 'default',
        },
        trigger: Platform.OS === 'android' ? { channelId: TRIP_UPDATES_CHANNEL_ID } : null,
      }).catch(() => undefined);
    });
  } catch {
    return () => {};
  }
}

export function subscribeToFcmNotificationOpens(
  onOpen: (id: string | null, data: Record<string, unknown>) => void,
): () => void {
  const messaging = getMessagingSafe();
  if (!messaging) return () => {};

  let active = true;
  void getInitialNotification(messaging)
    .then((message) => {
      if (!active) return;
      const data = extractMessageData(message);
      if (data) onOpen(message?.messageId ?? null, data);
    })
    .catch(() => undefined);

  let unsubscribe = () => {};
  try {
    unsubscribe = onNotificationOpenedApp(messaging, (message) => {
      const data = extractMessageData(message);
      if (data) onOpen(message.messageId ?? null, data);
    });
  } catch {
    unsubscribe = () => {};
  }

  return () => {
    active = false;
    unsubscribe();
  };
}

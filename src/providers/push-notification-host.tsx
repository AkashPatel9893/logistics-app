import { usePushNotifications } from '@/providers/use-push-notifications';

export function PushNotificationHost() {
  usePushNotifications();
  return null;
}

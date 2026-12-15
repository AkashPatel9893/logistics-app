import { ALL_UPI_APPS, UPI_APP_URI_PREFIXES, type UpiAppId } from '@/constants/payment-logos';
import { Linking } from '@/services/native/native';

const UPI_APP_IDS = new Set<string>(ALL_UPI_APPS.map((app) => app.id));

export function parseUpiAppId(value: string | undefined): UpiAppId | undefined {
  return value && UPI_APP_IDS.has(value) ? (value as UpiAppId) : undefined;
}

export function upiAppLabel(app: UpiAppId | undefined): string {
  if (!app) return 'UPI app';
  const match = ALL_UPI_APPS.find((item) => item.id === app);
  return match ? match.label.replace(/\s+UPI$/i, '') : 'UPI app';
}

/**
 * Opens the customer's chosen UPI app using its deep-link URI scheme (preserving all Easebuzz
 * `upi://pay?...` query parameters), falling back to the OS UPI intent chooser.
 */
export async function openUpiApp(upiUri: string, app?: UpiAppId): Promise<void> {
  if (app && /^upi:\/\/pay/i.test(upiUri)) {
    for (const prefix of UPI_APP_URI_PREFIXES[app]) {
      try {
        await Linking.openURL(upiUri.replace(/^upi:\/\/pay/i, prefix));
        return;
      } catch {
        // Try next scheme or fall back to the OS UPI chooser.
      }
    }
  }
  await Linking.openURL(upiUri);
}

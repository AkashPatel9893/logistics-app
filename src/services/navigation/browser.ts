import * as WebBrowser from 'expo-web-browser';

import { openExternalUrl } from '@/services/native/native';

export async function openInAppBrowser(url: string): Promise<void> {
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    openExternalUrl(url, 'Could not open this link right now.');
  }
}

export type AuthSessionResult = 'returned' | 'dismissed';

/**
 * Opens a page (a bank's or a payment gateway's) in the in-app browser and waits until it sends the
 * user back to `returnUrl` (an app deep link) or the user closes it.
 */
export async function openAuthSession(url: string, returnUrl: string): Promise<AuthSessionResult> {
  const result = await WebBrowser.openAuthSessionAsync(url, returnUrl);
  return result.type === 'success' ? 'returned' : 'dismissed';
}

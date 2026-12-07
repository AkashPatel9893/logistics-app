import { env } from '@/constants/env';

import { openInAppBrowser } from './browser';

/** Pages of the Ryno website the app links to. */
export type WebsitePage = 'terms' | 'privacy' | 'refunds' | 'about';

const PAGE_PATHS: Record<WebsitePage, string> = {
  terms: '/terms',
  privacy: '/privacy',
  refunds: '/refunds',
  about: '/about',
};

/** The page's full address, or null when `EXPO_PUBLIC_WEBSITE_URL` isn't set. */
export function websiteUrl(page: WebsitePage): string | null {
  if (!env.WEBSITE_URL) return null;
  return `${env.WEBSITE_URL.replace(/\/+$/, '')}${PAGE_PATHS[page]}`;
}

/**
 * Opens a website page in the in-app browser. Returns false, opening nothing, when no website is
 * set, so the caller can fall back (the Terms link shows the app's own text then).
 */
export function openWebsitePage(page: WebsitePage): boolean {
  const url = websiteUrl(page);
  if (!url) return false;
  void openInAppBrowser(url);
  return true;
}

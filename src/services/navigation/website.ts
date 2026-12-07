import type { Href } from 'expo-router';

import { env } from '@/constants/env';

/** Pages of the Ryno website the app links to. */
export type WebsitePage = 'terms' | 'privacy' | 'refunds' | 'about';

const PAGE_PATHS: Record<WebsitePage, string> = {
  terms: '/terms',
  privacy: '/privacy',
  refunds: '/refunds',
  about: '/about',
};

/** Header titles of the in-app page. */
export const WEBSITE_PAGE_TITLES: Record<WebsitePage, string> = {
  terms: 'Terms & Conditions',
  privacy: 'Privacy Policy',
  refunds: 'Refunds & cancellations',
  about: 'About Ryno',
};

export function isWebsitePage(value: unknown): value is WebsitePage {
  return typeof value === 'string' && value in PAGE_PATHS;
}

/** The page's full address, or null when `EXPO_PUBLIC_WEBSITE_URL` isn't set. */
export function websiteUrl(page: WebsitePage): string | null {
  if (!env.WEBSITE_URL) return null;
  return `${env.WEBSITE_URL.replace(/\/+$/, '')}${PAGE_PATHS[page]}`;
}

/**
 * The in-app page screen showing this website page (Ryno header, the page below), or null when no
 * website is set, so the caller can fall back (the Terms link shows the app's own text then).
 */
export function websitePageHref(page: WebsitePage): Href | null {
  if (!websiteUrl(page)) return null;
  return { pathname: '/web-page', params: { page } };
}

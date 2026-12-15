import { ONLINE_PAYMENTS_ENABLED } from '@/constants/env';

/** App screens a home banner may open (`ryno://wallet`, `/offers`, …). Anything else is ignored. */
const BANNER_APP_PATHS = new Set([
  '/home',
  '/orders',
  '/account',
  '/offers',
  '/wallet',
  ...(ONLINE_PAYMENTS_ENABLED ? ['/add-money'] : []),
  '/support',
  '/saved-addresses',
  '/refer-friends',
  '/settings',
]);

export type BannerTarget = { kind: 'app'; path: string } | { kind: 'web'; url: string };

/**
 * Where a banner's CMS `deep_link` leads: an https page (opened in the in-app browser) or one of
 * the app screens above. Null for an empty, unknown or unsafe link, so the banner falls back to
 * the Offers screen.
 */
export function bannerTarget(link: string | null | undefined): BannerTarget | null {
  const value = link?.trim();
  if (!value) return null;
  if (/^https:\/\/[^\s]+$/i.test(value)) return { kind: 'web', url: value };
  const path = `/${value.replace(/^ryno:\/\//i, '').replace(/^\/+/, '')}`;
  const [base = ''] = path.split(/[?#]/);
  const normalised = base.replace(/\/+$/, '') || '/';
  if (normalised === '/add-money' && !ONLINE_PAYMENTS_ENABLED) return null;
  return BANNER_APP_PATHS.has(normalised) ? { kind: 'app', path: normalised } : null;
}

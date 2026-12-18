import { registerSessionCleanup } from '@/utils/session-cleanup';

import { kvStorage } from './index';

const ORDER_IDS_KEY = 'preferred_ryno_credits_orders';
const RECENT_ORDER_LIMIT = 20;

function preferredOrderIds(): string[] {
  return kvStorage.getString(ORDER_IDS_KEY)?.split(',') ?? [];
}

/** This preference selects a checkout option on this device. It never reserves or spends credits. */
export function rememberRynoCreditsPreference(orderId: string): void {
  const recent = preferredOrderIds().filter((id) => id !== orderId);
  kvStorage.setString(ORDER_IDS_KEY, [orderId, ...recent].slice(0, RECENT_ORDER_LIMIT).join(','));
}

export function prefersRynoCredits(orderId: string): boolean {
  return preferredOrderIds().includes(orderId);
}

registerSessionCleanup(() => kvStorage.delete(ORDER_IDS_KEY));

import { storage } from '@/services/storage';
import { registerSessionCleanup } from '@/utils/session-cleanup';

const RATED_ORDERS_KEY = 'rated_orders';

interface StoredRatingEntry {
  rating: number | null;
  rated: true;
}

type RatedOrdersMap = Record<string, StoredRatingEntry>;

function readMap(): RatedOrdersMap {
  const raw = storage.getString(RATED_ORDERS_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: RatedOrdersMap = {};
    for (const [id, value] of Object.entries(parsed)) {
      if (typeof value === 'number' && value >= 1 && value <= 5) {
        out[id] = { rating: value, rated: true };
      } else if (
        value &&
        typeof value === 'object' &&
        (value as { rated?: unknown }).rated === true
      ) {
        const rawRating = (value as { rating?: unknown }).rating;
        const rating =
          typeof rawRating === 'number' && rawRating >= 1 && rawRating <= 5 ? rawRating : null;
        out[id] = { rating, rated: true };
      }
    }
    return out;
  } catch {
    return {};
  }
}

function writeMap(map: RatedOrdersMap): void {
  storage.set(RATED_ORDERS_KEY, JSON.stringify(map));
}

export function getStoredOrderRating(orderId: string): number | null {
  if (!orderId) return null;
  return readMap()[orderId]?.rating ?? null;
}

export function isOrderAlreadyRated(orderId: string | undefined): boolean {
  if (!orderId) return false;
  return Boolean(readMap()[orderId]?.rated);
}

export function saveStoredOrderRating(orderId: string, rating: number): void {
  if (!orderId || !(rating >= 1 && rating <= 5)) return;
  const map = readMap();
  map[orderId] = { rating, rated: true };
  writeMap(map);
}

export function markOrderAlreadyRated(orderId: string): void {
  if (!orderId) return;
  const map = readMap();
  map[orderId] = { rating: map[orderId]?.rating ?? null, rated: true };
  writeMap(map);
}

export function clearStoredOrderRatings(): void {
  storage.remove(RATED_ORDERS_KEY);
}

registerSessionCleanup(clearStoredOrderRatings);

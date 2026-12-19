import { STORAGE_KEYS } from '@/constants/storage-keys';
import { kvStorage } from '@/services/storage';
import { registerSessionCleanup } from '@/utils/session-cleanup';

/** Matches the backend 30-minute online payment expiry plus a 5-minute confirmation buffer. */
const PENDING_TOPUP_TTL_MS = 35 * 60_000;

export interface PendingTopup {
  paymentId: string;
  amount: number;
  createdAt: number;
  returnTo?: string;
}

function isPendingTopup(value: unknown): value is PendingTopup {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.paymentId === 'string' &&
    record.paymentId.trim().length > 0 &&
    typeof record.amount === 'number' &&
    Number.isFinite(record.amount) &&
    record.amount > 0 &&
    typeof record.createdAt === 'number' &&
    Number.isFinite(record.createdAt) &&
    (record.returnTo === undefined || typeof record.returnTo === 'string')
  );
}

export function loadPendingTopup(): PendingTopup | null {
  const raw = kvStorage.getString(STORAGE_KEYS.PENDING_TOPUP);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isPendingTopup(parsed)) {
      kvStorage.delete(STORAGE_KEYS.PENDING_TOPUP);
      return null;
    }
    if (Date.now() - parsed.createdAt > PENDING_TOPUP_TTL_MS) {
      kvStorage.delete(STORAGE_KEYS.PENDING_TOPUP);
      return null;
    }
    return parsed;
  } catch {
    kvStorage.delete(STORAGE_KEYS.PENDING_TOPUP);
    return null;
  }
}

export function savePendingTopup(input: {
  paymentId: string;
  amount: number;
  returnTo?: string;
}): void {
  const paymentId = input.paymentId.trim();
  if (!paymentId || !Number.isFinite(input.amount) || input.amount <= 0) return;
  const payload: PendingTopup = {
    paymentId,
    amount: input.amount,
    createdAt: Date.now(),
    ...(input.returnTo ? { returnTo: input.returnTo } : {}),
  };
  kvStorage.setString(STORAGE_KEYS.PENDING_TOPUP, JSON.stringify(payload));
}

export function clearPendingTopup(paymentId?: string): void {
  if (!paymentId) {
    kvStorage.delete(STORAGE_KEYS.PENDING_TOPUP);
    return;
  }
  const current = loadPendingTopup();
  if (!current || current.paymentId === paymentId) {
    kvStorage.delete(STORAGE_KEYS.PENDING_TOPUP);
  }
}

registerSessionCleanup(() => clearPendingTopup());

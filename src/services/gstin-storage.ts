import { STORAGE_KEYS } from '@/constants/storage-keys';
import { kvStorage } from '@/services/storage';
import { registerSessionCleanup } from '@/utils/session-cleanup';

/** Standard 15-character Indian GSTIN format. */
const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export function normalizeGstin(raw: string): string {
  return raw
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 15);
}

export function isValidGstin(raw: string): boolean {
  return GSTIN_PATTERN.test(normalizeGstin(raw));
}

export function loadSavedGstin(): string | null {
  const value = kvStorage.getString(STORAGE_KEYS.CUSTOMER_GSTIN)?.trim();
  return value ? value : null;
}

export function saveGstin(gstin: string | null): void {
  const normalized = gstin ? normalizeGstin(gstin) : '';
  if (normalized) kvStorage.setString(STORAGE_KEYS.CUSTOMER_GSTIN, normalized);
  else kvStorage.delete(STORAGE_KEYS.CUSTOMER_GSTIN);
}

registerSessionCleanup(() => {
  kvStorage.delete(STORAGE_KEYS.CUSTOMER_GSTIN);
});

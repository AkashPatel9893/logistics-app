export const GSTIN_LENGTH = 15;

/** Standard 15-character Indian GSTIN format (2-digit state code + 10-char PAN + entity + Z + checksum). */
export const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** Strips non-alphanumeric characters, uppercases, and clamps to 15 chars. */
export function normalizeGstin(raw: string): string {
  return raw
    .replace(/[^0-9A-Za-z]/g, '')
    .toUpperCase()
    .slice(0, GSTIN_LENGTH);
}

/** True when `value` matches the 15-character Indian GSTIN format. */
export function isValidGstin(value: string): boolean {
  return GSTIN_PATTERN.test(value.trim().toUpperCase());
}

import type { ApiError } from '@/utils/error';

export const DEFAULT_OTP_LENGTH = 6;
const MIN_OTP_LENGTH = 4;
const MAX_OTP_LENGTH = 8;

export const OTP_ERROR_CODES = new Set(['OTP_INVALID', 'OTP_EXPIRED', 'OTP_ATTEMPTS_EXCEEDED']);
export const OTP_RESET_COOLDOWN_CODES = new Set(['OTP_EXPIRED', 'OTP_ATTEMPTS_EXCEEDED']);

export function resolveOtpLength(value: unknown, fallback = DEFAULT_OTP_LENGTH): number {
  const parsed = Number(value);
  if (Number.isInteger(parsed) && parsed >= MIN_OTP_LENGTH && parsed <= MAX_OTP_LENGTH) {
    return parsed;
  }
  return fallback;
}

export function getRetryAfterSeconds(error: ApiError): number | null {
  const raw = error.details?.retry_after_seconds;
  if (raw === undefined || raw === null || raw === '') return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.ceil(parsed) : null;
}

export function formatRetryWait(seconds: number): string {
  const clamped = Math.max(1, Math.ceil(seconds));
  if (clamped < 60) {
    return clamped === 1 ? '1 second' : `${clamped} seconds`;
  }
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  const minLabel = mins === 1 ? '1 minute' : `${mins} minutes`;
  if (secs === 0) return minLabel;
  return `${minLabel} ${secs === 1 ? '1 second' : `${secs} seconds`}`;
}

export function formatCountdownMmSs(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

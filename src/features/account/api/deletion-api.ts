import { request } from '@/services/api/client';

export type DeletionState = 'NONE' | 'SCHEDULED';

export interface DeletionBlocker {
  code: string;
  message: string;
  details: Record<string, unknown>;
}

export interface DeletionStatus {
  state: DeletionState;
  requestedAt: string | null;
  scheduledFor: string | null;
  graceDays: number;
  canDelete: boolean;
  blockers: DeletionBlocker[];
  walletBalance: number;
  walletAckRequired: boolean;
}

export interface DeletionOtpResult {
  phoneMasked: string;
  expiresInSeconds: number;
}

export interface ScheduleDeletionInput {
  otp: string;
  reason: string | null;
  acknowledgeWalletForfeit: boolean;
  idempotencyKey: string;
}

interface RawDeletionBlocker {
  code?: string | null;
  message?: string | null;
  details?: Record<string, unknown> | null;
}

interface RawDeletionStatusResponse {
  state?: string | null;
  requested_at?: string | null;
  scheduled_for?: string | null;
  grace_days?: number | null;
  can_delete?: boolean | null;
  blockers?: RawDeletionBlocker[] | null;
  wallet_balance?: string | number | null;
  wallet_ack_required?: boolean | null;
}

interface RawDeletionOtpResponse {
  phone_masked?: string | null;
  expires_in_seconds?: number | null;
}

function toNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function mapStatus(raw: RawDeletionStatusResponse): DeletionStatus {
  const walletBalance = toNumber(raw.wallet_balance);
  return {
    state: raw.state === 'SCHEDULED' ? 'SCHEDULED' : 'NONE',
    requestedAt: raw.requested_at ?? null,
    scheduledFor: raw.scheduled_for ?? null,
    graceDays: typeof raw.grace_days === 'number' && raw.grace_days > 0 ? raw.grace_days : 30,
    canDelete: Boolean(raw.can_delete),
    blockers: (raw.blockers ?? []).map((b) => ({
      code: String(b.code ?? 'UNKNOWN'),
      message: String(b.message ?? ''),
      details: b.details ?? {},
    })),
    walletBalance,
    walletAckRequired: Boolean(raw.wallet_ack_required) || walletBalance > 0,
  };
}

export function createDeletionIdempotencyKey(): string {
  return `del-${Date.now()}-${Math.random().toString(36).slice(2, 12)}-${Math.random().toString(36).slice(2, 10)}`;
}

export const deletionApi = {
  getStatus: async (signal?: AbortSignal): Promise<DeletionStatus> => {
    const res = await request<RawDeletionStatusResponse>({ url: '/me/deletion', signal });
    return mapStatus(res);
  },

  requestOtp: async (): Promise<DeletionOtpResult> => {
    const res = await request<RawDeletionOtpResponse>({
      url: '/me/deletion/otp',
      method: 'POST',
    });
    return {
      phoneMasked: res.phone_masked?.trim() || '',
      expiresInSeconds:
        typeof res.expires_in_seconds === 'number' && res.expires_in_seconds > 0
          ? res.expires_in_seconds
          : 300,
    };
  },

  schedule: async (input: ScheduleDeletionInput): Promise<DeletionStatus> => {
    const trimmedReason = input.reason?.trim() || null;
    const res = await request<RawDeletionStatusResponse>({
      url: '/me/deletion',
      method: 'POST',
      headers: { 'Idempotency-Key': input.idempotencyKey },
      data: {
        otp: input.otp,
        reason: trimmedReason,
        acknowledge_wallet_forfeit: input.acknowledgeWalletForfeit,
      },
    });
    return mapStatus(res);
  },
};

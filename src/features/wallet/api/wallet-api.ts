import { request } from '@/services/api/client';
import type { Wallet, WalletTransaction } from '@/types/api-models';

interface RawWalletResponse {
  balance?: number | string | null;
}

interface RawWalletTransaction {
  id: string;
  title?: string | null;
  kind?: string | null;
  amount: number | string;
  balance_after?: number | string | null;
  order_id?: string | null;
  created_at: string;
}

export interface WalletBalance {
  balance: number;
}

function parseOptionalNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export const walletApi = {
  getBalance: async (signal?: AbortSignal): Promise<WalletBalance> => {
    const res = await request<RawWalletResponse>({ url: '/wallet', signal });
    return { balance: Number(res.balance ?? 0) };
  },

  get: async (signal?: AbortSignal): Promise<Wallet> => {
    const [res, txs] = await Promise.all([
      request<RawWalletResponse>({ url: '/wallet', signal }),
      request<RawWalletTransaction[]>({ url: '/wallet/transactions', signal }),
    ]);
    const transactions: WalletTransaction[] = (txs ?? []).map((t) => {
      const amount = Number(t.amount);
      return {
        id: String(t.id),
        title: t.title ?? t.kind ?? '',
        amount,
        createdAt: t.created_at,
        kind: amount >= 0 ? ('credit' as const) : ('debit' as const),
        balanceAfter: parseOptionalNumber(t.balance_after),
        orderId: t.order_id ? String(t.order_id) : null,
        rawKind: t.kind ?? undefined,
      };
    });
    return { balance: Number(res.balance ?? 0), transactions };
  },
};

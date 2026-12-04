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
  created_at: string;
}

export const walletApi = {
  get: async (signal?: AbortSignal): Promise<Wallet> => {
    const [res, txs] = await Promise.all([
      request<RawWalletResponse>({ url: '/wallet', signal }),
      request<RawWalletTransaction[]>({ url: '/wallet/transactions', signal }),
    ]);
    const transactions: WalletTransaction[] = (txs ?? []).map((t) => ({
      id: t.id,
      title: t.title ?? t.kind ?? '',
      amount: Number(t.amount),
      createdAt: t.created_at,
      kind: Number(t.amount) >= 0 ? ('credit' as const) : ('debit' as const),
    }));
    return { balance: Number(res.balance ?? 0), transactions };
  },
};

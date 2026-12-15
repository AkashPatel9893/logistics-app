import { request } from '@/services/api/client';

interface RawReferralView {
  code?: string | null;
  share_link?: string | null;
  share_message?: string | null;
  total_earned?: string | number | null;
  rewards?: { label?: string | null; amount?: string | number | null }[] | null;
  referrals?:
    | {
        name?: string | null;
        status?: string | null;
        reward_amount?: string | number | null;
        created_at?: string | null;
      }[]
    | null;
}

export type ReferralFriendStatus = 'SIGNED_UP' | 'ONBOARDED' | 'REWARDED' | 'EXPIRED' | 'OTHER';

export interface ReferralFriend {
  name: string;
  status: ReferralFriendStatus;
  rewardAmount: number;
  joinedAt: string;
}

export interface ReferralInfo {
  code: string;
  shareLink: string;
  shareMessage: string;
  totalEarned: number;
  /** What you get per friend today (the backend's "Per friend" line), or null when none. */
  rewardPerFriend: number | null;
  friends: ReferralFriend[];
}

const STATUSES = new Set<ReferralFriendStatus>(['SIGNED_UP', 'ONBOARDED', 'REWARDED', 'EXPIRED']);

const money = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export const referralApi = {
  /** Your referral code (the backend creates it on the first call), rewards and friends. */
  get: async (signal?: AbortSignal): Promise<ReferralInfo> => {
    const res = await request<RawReferralView>({ url: '/customers/me/referral', signal });
    const code = res.code?.trim() ?? '';
    const shareLink = res.share_link?.trim() ?? '';
    const reward = (res.rewards ?? []).map((r) => money(r.amount)).find((amount) => amount > 0);
    return {
      code,
      shareLink,
      shareMessage: res.share_message?.trim() || [code, shareLink].filter(Boolean).join(' '),
      totalEarned: money(res.total_earned),
      rewardPerFriend: reward ?? null,
      friends: (res.referrals ?? []).map((f) => {
        const status = String(f.status ?? '').toUpperCase() as ReferralFriendStatus;
        return {
          name: f.name?.trim() || 'A friend',
          status: STATUSES.has(status) ? status : 'OTHER',
          rewardAmount: money(f.reward_amount),
          joinedAt: f.created_at ?? '',
        };
      }),
    };
  },
};

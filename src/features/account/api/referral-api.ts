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
  trigger?: string | null;
  trigger_trips?: number | null;
  deadline_days?: number | null;
  friend_bonus?: string | number | null;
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
  shareLink: string | null;
  shareMessage: string;
  totalEarned: number;
  /** What you get per friend today (the backend's "Per friend" line), or null when none. */
  rewardPerFriend: number | null;
  trigger: 'SIGNED_UP' | 'FIRST_ORDER_COMPLETED' | string | null;
  triggerTrips: number | null;
  deadlineDays: number | null;
  friendBonus: number;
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
    const shareLink = res.share_link?.trim() || null;
    const reward = (res.rewards ?? []).map((r) => money(r.amount)).find((amount) => amount > 0);
    const trigger = res.trigger?.trim().toUpperCase() || null;
    const triggerTrips =
      typeof res.trigger_trips === 'number' && res.trigger_trips > 0 ? res.trigger_trips : null;
    const deadlineDays =
      typeof res.deadline_days === 'number' && res.deadline_days > 0 ? res.deadline_days : null;
    const friendBonus = Math.max(0, money(res.friend_bonus));
    return {
      code,
      shareLink,
      shareMessage: res.share_message?.trim() || [code, shareLink].filter(Boolean).join(' '),
      totalEarned: money(res.total_earned),
      rewardPerFriend: reward ?? null,
      trigger,
      triggerTrips,
      deadlineDays,
      friendBonus,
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

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { authApi } from '@/services/api/auth';
import { useAuthStore } from '@/store/auth-store';
import type { UsageType, User } from '@/types/api-models';

type SendOtpInput = string | { phone: string; otpLength?: number };

function syncUserToStore(incoming: User): void {
  const state = useAuthStore.getState();
  if (state.status !== 'signIn' || !incoming.isOnboarded) return;
  const existing = state.user;
  const merged: User = {
    ...(existing ?? incoming),
    ...incoming,
    id: incoming.id || existing?.id || '',
    name: incoming.name || existing?.name || '',
    email: incoming.email || existing?.email || '',
    phone: incoming.phone ?? existing?.phone ?? null,
    gstin: incoming.gstin !== undefined ? incoming.gstin : (existing?.gstin ?? null),
    bookingBlocked: Boolean(incoming.bookingBlocked),
    bookingBlockReason: incoming.bookingBlockReason ?? null,
    isOnboarded: true,
  };
  if (
    !existing ||
    existing.id !== merged.id ||
    existing.name !== merged.name ||
    existing.email !== merged.email ||
    existing.phone !== merged.phone ||
    (existing.gstin ?? null) !== (merged.gstin ?? null) ||
    Boolean(existing.bookingBlocked) !== Boolean(merged.bookingBlocked) ||
    (existing.bookingBlockReason ?? null) !== (merged.bookingBlockReason ?? null) ||
    existing.isOnboarded !== merged.isOnboarded
  ) {
    state.setUser(merged);
  }
}

export function useProfileQuery() {
  const isOnboarded = useAuthStore((state) => state.user?.isOnboarded === true);
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: async ({ signal }) => {
      const profile = await authApi.getMe(signal);
      syncUserToStore(profile);
      return profile;
    },
    enabled: isOnboarded,
  });
}

export function useSendOtp() {
  return useMutation({
    mutationFn: (input: SendOtpInput) =>
      typeof input === 'string'
        ? authApi.sendOtp(input)
        : authApi.sendOtp(input.phone, input.otpLength),
  });
}

export function useVerifyOtp() {
  return useMutation({
    mutationFn: ({ phone, otp }: { phone: string; otp: string }) => authApi.verifyOtp(phone, otp),
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      name?: string;
      phone?: string;
      gstin?: string | null;
      usageType?: UsageType;
      ageConfirmed?: boolean;
      referralCode?: string;
    }) => authApi.updateProfile(input),
    onSuccess: ({ user }) => {
      syncUserToStore(user);
      queryClient.setQueryData(queryKeys.me, user);
    },
  });
}

export function useUpdateProfileName() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.updateName,
    onSuccess: (updated) => {
      syncUserToStore(updated);
      queryClient.setQueryData(queryKeys.me, updated);
    },
  });
}

export function useIdentity() {
  return useQuery({
    queryKey: queryKeys.identity,
    queryFn: ({ signal }) => authApi.getIdentity(signal),
  });
}

export function useRequestEmailCode() {
  return useMutation({ mutationFn: authApi.requestEmailCode });
}

export function useVerifyEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.verifyEmail,
    onSuccess: (identity) => queryClient.setQueryData(queryKeys.identity, identity),
  });
}

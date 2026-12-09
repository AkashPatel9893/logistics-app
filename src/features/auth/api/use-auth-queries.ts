import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authApi } from '@/services/api/auth';
import type { UsageType } from '@/types/api-models';
import { useAuthStore } from '@/store/auth-store';

import { queryKeys } from '@/constants/query-keys';

export function useProfileQuery() {
  const isOnboarded = useAuthStore((state) => state.user?.isOnboarded === true);
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: ({ signal }) => authApi.getMe(signal),
    enabled: isOnboarded,
  });
}

export function useSendOtp() {
  return useMutation({ mutationFn: (phone: string) => authApi.sendOtp(phone) });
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
      usageType?: UsageType;
      ageConfirmed?: boolean;
      referralCode?: string;
    }) => authApi.updateProfile(input),
    onSuccess: ({ user }) => {
      useAuthStore.getState().setUser(user);
      queryClient.setQueryData(queryKeys.me, user);
    },
  });
}

export function useUpdateProfileName() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.updateName,
    onSuccess: (updated) => {
      useAuthStore.getState().setUser(updated);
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

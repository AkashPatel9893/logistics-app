import { deviceInfo } from '@/lib/device';
import { getDevicePushToken } from '@/lib/push';

import { ApiError } from './api-error';
import { API_BASE_URL } from '@/config/env';

import { request } from './client';
import { removeToken, setToken } from '../auth/utils';
import type { AccountIdentity, AuthSession, OtpChallenge, UsageType, User } from './models';

function toPhone(mobile: string): string {
  return `+91${mobile.replace(/\D/g, '').slice(-10)}`;
}

export const authApi = {
  /**
   * Ends this session on the server (`POST /auth/logout`) so its tokens stop working. Sent with
   * the token given (the app has already forgotten it), in the background with a 5 s limit:
   * logging out never waits on the network.
   */
  endSession: async (accessToken: string): Promise<void> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5_000);
    try {
      await fetch(`${API_BASE_URL.replace(/\/+$/, '')}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ all_sessions: false }),
        signal: controller.signal,
      });
    } catch {
      // Offline or timed out: the phone is logged out either way.
    } finally {
      clearTimeout(timer);
    }
  },

  sendOtp: async (identifier: string): Promise<OtpChallenge> => {
    const phone = toPhone(identifier);
    const res = await request<any>({
      method: 'POST',
      url: '/auth/otp/request',
      data: { phone, app_type: 'CUSTOMER' },
    });
    return {
      otpLength: 6,
      resendInSeconds: 30,
      expiresInSeconds: res?.expires_in_seconds ?? 300,
    };
  },

  verifyOtp: async (identifier: string, otp: string): Promise<AuthSession> => {
    const phone = toPhone(identifier);
    const pushToken = await getDevicePushToken();
    const res = await request<any>({
      method: 'POST',
      url: '/auth/otp/verify',
      data: {
        phone,
        app_type: 'CUSTOMER',
        code: otp,
        device: { ...deviceInfo(), ...(pushToken ? { push_token: pushToken } : {}) },
      },
    });
    setToken({ accessToken: res.access_token, refreshToken: res.refresh_token });
    let profile: any = null;
    try {
      profile = await request<any>({ url: '/customers/me' });
    } catch (error) {
      if (!(error instanceof ApiError) || error.code !== 'CUSTOMER_PROFILE_NOT_FOUND') {
        removeToken();
        throw error;
      }
    }
    return {
      accessToken: res.access_token,
      refreshToken: res.refresh_token,
      user: {
        id: profile?.id ?? res.user?.id ?? '',
        email: '',
        name: profile?.display_name ?? '',
        phone,
        usageType: 'personal',
        isOnboarded: profile !== null,
      },
    };
  },

  getMe: async (signal?: AbortSignal): Promise<User> => {
    try {
      const res = await request<any>({ url: '/customers/me', signal });
      return {
        id: res.id,
        email: res.email ?? '',
        name: res.display_name ?? '',
        phone: res.phone ?? res.phone_masked ?? null,
        usageType: 'personal',
        isOnboarded: true,
      };
    } catch (error) {
      if (!(error instanceof ApiError) || error.code !== 'CUSTOMER_PROFILE_NOT_FOUND') throw error;
      return {
        id: '',
        email: '',
        name: '',
        phone: null,
        usageType: 'personal',
        isOnboarded: false,
      };
    }
  },

  updateProfile: async (input: {
    name?: string;
    phone?: string;
    usageType?: UsageType;
    ageConfirmed?: boolean;
  }): Promise<User> => {
    const res = await request<any>({
      method: 'PUT',
      url: '/customers/me',
      data: {
        display_name: input.name,
        preferred_language: 'en',
        ...(input.ageConfirmed ? { age_confirmed: true } : {}),
      },
    });
    return {
      id: res.id,
      email: res.email ?? '',
      name: res.display_name ?? input.name,
      phone: res.phone ?? input.phone ?? null,
      usageType: 'personal',
      isOnboarded: true,
    };
  },

  updateName: async (name: string): Promise<User> => {
    const current = await request<any>({ url: '/customers/me' });
    const res = await request<any>({
      method: 'PUT',
      url: '/customers/me',
      data: { display_name: name, preferred_language: current.preferred_language },
    });
    return {
      id: res.id,
      email: res.email ?? '',
      name: res.display_name,
      phone: res.phone ?? null,
      usageType: 'personal',
      isOnboarded: true,
    };
  },

  getIdentity: async (signal?: AbortSignal): Promise<AccountIdentity> => {
    const res = await request<any>({ url: '/auth/me', signal });
    return { email: res.email ?? null, emailVerified: Boolean(res.email_verified) };
  },

  requestEmailCode: async (email: string): Promise<number> => {
    const res = await request<any>({
      method: 'POST',
      url: '/auth/email/otp/request',
      data: { email },
    });
    return Number(res.expires_in_seconds ?? 600);
  },

  verifyEmail: async (input: { email: string; code: string }): Promise<AccountIdentity> => {
    const res = await request<any>({ method: 'POST', url: '/auth/email/verify', data: input });
    return { email: res.email ?? null, emailVerified: Boolean(res.email_verified) };
  },
};

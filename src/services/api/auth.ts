import { fetch } from 'react-native-nitro-fetch';

import { deviceInfo } from '@/services/native/device';
import { getDevicePushToken } from '@/services/notifications/push';

import { ApiError } from '@/utils/error';
import { API_BASE_URL } from '@/constants/env';
import { getSelectedLanguage, hydrateLanguageFromProfile, type LanguageCode } from '@/lib/i18n';

import { request } from './client';
import { removeToken, setToken } from '@/services/auth/token-storage';
import type {
  AccountIdentity,
  AuthSession,
  OtpChallenge,
  UsageType,
  User,
} from '@/types/api-models';

interface RawOtpRequestResponse {
  expires_in_seconds?: number;
}

interface RawOtpVerifyResponse {
  access_token: string;
  refresh_token: string;
  user?: { id?: string; email?: string | null; name?: string | null };
}

interface RawCustomerPreferences {
  language?: string | null;
  push_enabled?: boolean | null;
  sms_enabled?: boolean | null;
  email_enabled?: boolean | null;
  whatsapp_enabled?: boolean | null;
  marketing_opt_in?: boolean | null;
  refund_destination?: string | null;
}

interface RawCustomerProfile {
  id: string;
  email?: string | null;
  display_name?: string | null;
  phone?: string | null;
  phone_masked?: string | null;
  gstin?: string | null;
  preferred_language?: string | null;
  booking_blocked?: boolean | null;
  booking_block_reason?: string | null;
  /** Only on the first PUT /customers/me with a `referral_code`. */
  referral?: { applied?: boolean; error_code?: string | null } | null;
}

/** Why a friend's code was not linked at sign-up (sign-up itself always goes through). */
export type ReferralCodeError =
  'REFERRAL_CODE_INVALID' | 'REFERRAL_SELF' | 'REFERRAL_TOO_LATE' | 'OTHER';

export interface ProfileSaveResult {
  user: User;
  /** Null when no code was sent. */
  referral: { applied: true } | { applied: false; error: ReferralCodeError } | null;
}

const REFERRAL_ERRORS = new Set<ReferralCodeError>([
  'REFERRAL_CODE_INVALID',
  'REFERRAL_SELF',
  'REFERRAL_TOO_LATE',
]);

function referralResult(
  raw: RawCustomerProfile['referral'],
  sent: boolean,
): ProfileSaveResult['referral'] {
  if (!sent) return null;
  if (raw?.applied) return { applied: true };
  const code = String(raw?.error_code ?? '') as ReferralCodeError;
  return { applied: false, error: REFERRAL_ERRORS.has(code) ? code : 'OTHER' };
}

interface RawAuthIdentity {
  email?: string | null;
  email_verified?: boolean;
}

interface RawDeviceRegisterResponse {
  device_uuid: string;
  app_type: string;
  platform: 'ANDROID' | 'IOS';
  app_version?: string | null;
  push_registered: boolean;
}

function toPhone(mobile: string): string {
  return `+91${mobile.replace(/\D/g, '').slice(-10)}`;
}

export const authApi = {
  endSession: async (accessToken: string, allSessions = false): Promise<void> => {
    try {
      await fetch(`${API_BASE_URL.replace(/\/+$/, '')}/auth/logout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'X-Client-App': 'customer',
        },
        body: JSON.stringify({ all_sessions: allSessions }),
        timeoutMs: 5_000,
      });
    } catch {}
  },

  sendOtp: async (identifier: string, otpLength = 6): Promise<OtpChallenge> => {
    const phone = toPhone(identifier);
    const res = await request<RawOtpRequestResponse>({
      method: 'POST',
      url: '/auth/otp/request',
      data: { phone, app_type: 'CUSTOMER' },
    });
    return {
      otpLength,
      resendInSeconds: 30,
      expiresInSeconds: res?.expires_in_seconds ?? 300,
    };
  },

  verifyOtp: async (identifier: string, otp: string): Promise<AuthSession> => {
    const phone = toPhone(identifier);
    const pushToken = await getDevicePushToken();
    const res = await request<RawOtpVerifyResponse>({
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
    let profile: RawCustomerProfile | null = null;
    try {
      profile = await request<RawCustomerProfile>({ url: '/customers/me' });
      hydrateLanguageFromProfile(profile.preferred_language);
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
        email: profile?.email ?? res.user?.email ?? '',
        name: profile?.display_name ?? res.user?.name ?? '',
        phone,
        gstin: profile?.gstin ?? null,
        usageType: 'personal',
        isOnboarded: profile !== null,
        bookingBlocked: Boolean(profile?.booking_blocked),
        bookingBlockReason: profile?.booking_block_reason ?? null,
      },
    };
  },

  getMe: async (signal?: AbortSignal): Promise<User> => {
    try {
      const res = await request<RawCustomerProfile>({ url: '/customers/me', signal });
      hydrateLanguageFromProfile(res.preferred_language);
      return {
        id: res.id,
        email: res.email ?? '',
        name: res.display_name ?? '',
        phone: res.phone ?? res.phone_masked ?? null,
        gstin: res.gstin ?? null,
        usageType: 'personal',
        isOnboarded: true,
        bookingBlocked: Boolean(res.booking_blocked),
        bookingBlockReason: res.booking_block_reason ?? null,
      };
    } catch (error) {
      if (!(error instanceof ApiError) || error.code !== 'CUSTOMER_PROFILE_NOT_FOUND') throw error;
      return {
        id: '',
        email: '',
        name: '',
        phone: null,
        gstin: null,
        usageType: 'personal',
        isOnboarded: false,
        bookingBlocked: false,
        bookingBlockReason: null,
      };
    }
  },

  updateProfile: async (input: {
    name?: string;
    phone?: string;
    gstin?: string | null;
    usageType?: UsageType;
    ageConfirmed?: boolean;
    /** A friend's referral code; only counts on the first save (sign-up). */
    referralCode?: string;
  }): Promise<ProfileSaveResult> => {
    const referralCode = input.referralCode?.trim().toUpperCase() || undefined;
    const res = await request<RawCustomerProfile>({
      method: 'PUT',
      url: '/customers/me',
      data: {
        display_name: input.name,
        preferred_language: getSelectedLanguage(),
        ...(input.gstin !== undefined ? { gstin: input.gstin } : {}),
        ...(input.ageConfirmed ? { age_confirmed: true } : {}),
        ...(referralCode ? { referral_code: referralCode } : {}),
      },
    });
    return {
      user: {
        id: res.id,
        email: res.email ?? '',
        name: res.display_name ?? input.name ?? '',
        phone: res.phone ?? input.phone ?? null,
        gstin: res.gstin ?? null,
        usageType: 'personal',
        isOnboarded: true,
        bookingBlocked: Boolean(res.booking_blocked),
        bookingBlockReason: res.booking_block_reason ?? null,
      },
      referral: referralResult(res.referral, Boolean(referralCode)),
    };
  },

  updateName: async (name: string): Promise<User> => {
    const res = await request<RawCustomerProfile>({
      method: 'PUT',
      url: '/customers/me',
      data: { display_name: name, preferred_language: getSelectedLanguage() },
    });
    return {
      id: res.id,
      email: res.email ?? '',
      name: res.display_name ?? name,
      phone: res.phone ?? null,
      gstin: res.gstin ?? null,
      usageType: 'personal',
      isOnboarded: true,
      bookingBlocked: Boolean(res.booking_blocked),
      bookingBlockReason: res.booking_block_reason ?? null,
    };
  },

  updateLanguage: async (code: LanguageCode): Promise<void> => {
    const current = await request<RawCustomerProfile>({ url: '/customers/me' });
    if (!current.display_name) return;
    await request<RawCustomerProfile>({
      method: 'PUT',
      url: '/customers/me',
      data: { display_name: current.display_name, preferred_language: code },
    });
  },

  syncPreferencesLanguage: async (code: LanguageCode): Promise<void> => {
    const current = await request<RawCustomerPreferences>({ url: '/customers/me/preferences' });
    await request<RawCustomerPreferences>({
      method: 'PUT',
      url: '/customers/me/preferences',
      data: {
        language: code,
        push_enabled: current.push_enabled ?? true,
        sms_enabled: current.sms_enabled ?? true,
        email_enabled: current.email_enabled ?? false,
        whatsapp_enabled: current.whatsapp_enabled ?? false,
        marketing_opt_in: current.marketing_opt_in ?? false,
        refund_destination: current.refund_destination === 'WALLET' ? 'WALLET' : 'SOURCE',
      },
    });
  },

  getIdentity: async (signal?: AbortSignal): Promise<AccountIdentity> => {
    const res = await request<RawAuthIdentity>({ url: '/auth/me', signal });
    return { email: res.email ?? null, emailVerified: Boolean(res.email_verified) };
  },

  requestEmailCode: async (email: string): Promise<number> => {
    const res = await request<RawOtpRequestResponse>({
      method: 'POST',
      url: '/auth/email/otp/request',
      data: { email },
    });
    return Number(res.expires_in_seconds ?? 600);
  },

  registerDevice: async (pushToken: string | null): Promise<RawDeviceRegisterResponse> => {
    const normalized = pushToken?.trim() || null;
    return request<RawDeviceRegisterResponse>({
      method: 'PUT',
      url: '/auth/device',
      data: {
        ...deviceInfo(),
        push_token: normalized,
      },
    });
  },

  verifyEmail: async (input: { email: string; code: string }): Promise<AccountIdentity> => {
    const res = await request<RawAuthIdentity>({
      method: 'POST',
      url: '/auth/email/verify',
      data: input,
    });
    return { email: res.email ?? null, emailVerified: Boolean(res.email_verified) };
  },
};

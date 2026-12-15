import { request } from '@/services/api/client';

export type RefundDestination = 'SOURCE' | 'WALLET';

export interface CustomerPreferences {
  language: string;
  pushEnabled: boolean;
  smsEnabled: boolean;
  emailEnabled: boolean;
  whatsappEnabled: boolean;
  marketingOptIn: boolean;
  refundDestination: RefundDestination;
}

interface RawPreferencesPayload {
  language?: string | null;
  push_enabled?: boolean | null;
  sms_enabled?: boolean | null;
  email_enabled?: boolean | null;
  whatsapp_enabled?: boolean | null;
  marketing_opt_in?: boolean | null;
  refund_destination?: string | null;
}

function mapPreferences(raw: RawPreferencesPayload): CustomerPreferences {
  return {
    language: raw.language?.trim() || 'en',
    pushEnabled: raw.push_enabled ?? true,
    smsEnabled: raw.sms_enabled ?? true,
    emailEnabled: raw.email_enabled ?? false,
    whatsappEnabled: raw.whatsapp_enabled ?? false,
    marketingOptIn: raw.marketing_opt_in ?? false,
    refundDestination: raw.refund_destination === 'WALLET' ? 'WALLET' : 'SOURCE',
  };
}

function toWirePayload(prefs: CustomerPreferences): RawPreferencesPayload {
  return {
    language: prefs.language,
    push_enabled: prefs.pushEnabled,
    sms_enabled: prefs.smsEnabled,
    email_enabled: prefs.emailEnabled,
    whatsapp_enabled: prefs.whatsappEnabled,
    marketing_opt_in: prefs.marketingOptIn,
    refund_destination: prefs.refundDestination,
  };
}

export const preferencesApi = {
  get: async (signal?: AbortSignal): Promise<CustomerPreferences> => {
    const res = await request<RawPreferencesPayload>({
      url: '/customers/me/preferences',
      signal,
    });
    return mapPreferences(res);
  },

  update: async (prefs: CustomerPreferences): Promise<CustomerPreferences> => {
    const res = await request<RawPreferencesPayload>({
      url: '/customers/me/preferences',
      method: 'PUT',
      data: toWirePayload(prefs),
    });
    return mapPreferences(res);
  },
};

import { appBuildNumber, appVersionString } from '@/services/native/device';
import { Platform } from '@/services/native/native';

import { request } from './client';

export type AppUpdateMode = 'FORCE' | 'SOFT' | 'NONE';

export interface AppVersionCheckResult {
  update: AppUpdateMode;
  updateUrl: string | null;
  message: string | null;
  latestVersion: string | null;
}

interface RawVersionCheckResponse {
  update?: string | null;
  update_url?: string | null;
  message?: string | null;
  latest_version?: string | null;
}

export const appVersionApi = {
  check: async (language: string, signal?: AbortSignal): Promise<AppVersionCheckResult> => {
    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    const version = appVersionString();
    const build = appBuildNumber();
    const lang = language === 'hi' ? 'hi' : 'en';

    const res = await request<RawVersionCheckResponse>({
      url: '/app/version-check',
      params: {
        app: 'customer',
        platform,
        version,
        ...(build !== undefined ? { build } : {}),
        lang,
      },
      signal,
    });

    const rawMode = String(res?.update ?? 'NONE').toUpperCase();
    const update: AppUpdateMode =
      rawMode === 'FORCE' ? 'FORCE' : rawMode === 'SOFT' ? 'SOFT' : 'NONE';

    return {
      update,
      updateUrl: res?.update_url?.trim() || null,
      message: res?.message?.trim() || null,
      latestVersion: res?.latest_version?.trim() || null,
    };
  },
};

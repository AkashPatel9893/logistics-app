import Constants from 'expo-constants';

import { Platform } from '@/services/native/native';
import { kvStorage } from '@/services/storage';

const DEVICE_ID_KEY = 'device_install_id';
const APP_VERSION_MAX_LENGTH = 32;

function installId(): string {
  const existing = kvStorage.getString(DEVICE_ID_KEY);
  if (existing) return existing;
  const random = () => Math.random().toString(36).slice(2, 10);
  const id = `${Platform.OS}-${Date.now().toString(36)}-${random()}${random()}`;
  kvStorage.setString(DEVICE_ID_KEY, id);
  return id;
}

function appVersion(): string | undefined {
  const raw = Constants.expoConfig?.version ?? Constants.expoRuntimeVersion;
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  return trimmed ? trimmed.slice(0, APP_VERSION_MAX_LENGTH) : undefined;
}

export function deviceInfo(): {
  device_uuid: string;
  platform: 'IOS' | 'ANDROID' | 'WEB';
  app_version?: string;
} {
  const platform = Platform.OS === 'ios' ? 'IOS' : Platform.OS === 'android' ? 'ANDROID' : 'WEB';
  const app_version = appVersion();
  return {
    device_uuid: installId(),
    platform,
    ...(app_version ? { app_version } : {}),
  };
}

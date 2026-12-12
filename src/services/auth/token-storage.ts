import * as SecureStore from 'expo-secure-store';

import { Platform } from '@/services/native/native';
import { kvStorage, SECURE_STORE_OPTIONS, STORAGE_KEYS } from '@/services/storage';
import type { User } from '@/types/api-models';
import { logger } from '@/utils/logger';

export type TokenType = {
  accessToken: string;
  refreshToken: string;
};

let sessionVersion = 0;
let cachedToken: TokenType | null | undefined = undefined;

function parseToken(raw: string | null): TokenType | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<TokenType> | null;
    if (
      parsed &&
      typeof parsed.accessToken === 'string' &&
      parsed.accessToken.length > 0 &&
      typeof parsed.refreshToken === 'string' &&
      parsed.refreshToken.length > 0
    ) {
      return { accessToken: parsed.accessToken, refreshToken: parsed.refreshToken };
    }
    return null;
  } catch {
    return null;
  }
}

function writeSecureToken(value: TokenType): void {
  const serialized = JSON.stringify(value);
  if (Platform.OS === 'web') {
    kvStorage.setString(STORAGE_KEYS.TOKEN, serialized);
    return;
  }
  try {
    SecureStore.setItem(STORAGE_KEYS.TOKEN, serialized, SECURE_STORE_OPTIONS);
    // Ensure no legacy copy lingers in MMKV.
    kvStorage.delete(STORAGE_KEYS.TOKEN);
  } catch (error) {
    logger.warn('Failed to persist auth token in SecureStore', error);
  }
}

function readSecureToken(): TokenType | null {
  if (Platform.OS === 'web') {
    return parseToken(kvStorage.getString(STORAGE_KEYS.TOKEN));
  }
  try {
    const stored = parseToken(SecureStore.getItem(STORAGE_KEYS.TOKEN, SECURE_STORE_OPTIONS));
    if (stored) {
      if (kvStorage.getString(STORAGE_KEYS.TOKEN) !== null) {
        kvStorage.delete(STORAGE_KEYS.TOKEN);
      }
      return stored;
    }
  } catch (error) {
    logger.warn('Failed to read auth token from SecureStore', error);
    return null;
  }

  // Seamless one-time migration for sessions stored in MMKV before SecureStore hardening.
  const legacy = parseToken(kvStorage.getString(STORAGE_KEYS.TOKEN));
  if (legacy) {
    try {
      SecureStore.setItem(STORAGE_KEYS.TOKEN, JSON.stringify(legacy), SECURE_STORE_OPTIONS);
      kvStorage.delete(STORAGE_KEYS.TOKEN);
    } catch (error) {
      logger.warn('Failed to migrate legacy auth token to SecureStore', error);
    }
    return legacy;
  }

  return null;
}

export const getSessionVersion = (): number => sessionVersion;

export const setToken = (value: TokenType): void => {
  sessionVersion += 1;
  cachedToken = value;
  writeSecureToken(value);
};

export const setRefreshedToken = (value: TokenType, version: number): boolean => {
  if (version !== sessionVersion) return false;
  cachedToken = value;
  writeSecureToken(value);
  return true;
};

export const getToken = (): TokenType | null => {
  if (cachedToken !== undefined) return cachedToken;
  cachedToken = readSecureToken();
  return cachedToken;
};

export const removeToken = (): void => {
  sessionVersion += 1;
  const deleteVersion = sessionVersion;
  cachedToken = null;
  kvStorage.delete(STORAGE_KEYS.TOKEN);
  if (Platform.OS === 'web') return;
  try {
    // Synchronously overwrite so a fast app kill before deleteItemAsync completes cannot leave a token behind.
    SecureStore.setItem(STORAGE_KEYS.TOKEN, '', SECURE_STORE_OPTIONS);
  } catch (error) {
    logger.warn('Failed to clear auth token in SecureStore', error);
  }
  void SecureStore.deleteItemAsync(STORAGE_KEYS.TOKEN, SECURE_STORE_OPTIONS)
    .then(() => {
      if (sessionVersion !== deleteVersion && cachedToken) {
        writeSecureToken(cachedToken);
      }
    })
    .catch(() => {});
};

export const getUser = (): User | null => {
  const value = kvStorage.getString(STORAGE_KEYS.USER);
  if (!value) return null;
  try {
    return JSON.parse(value) as User;
  } catch {
    return null;
  }
};

export const setUser = (value: User | null): void => {
  if (value) kvStorage.setString(STORAGE_KEYS.USER, JSON.stringify(value));
  else kvStorage.delete(STORAGE_KEYS.USER);
};

import { requireOptionalNativeModule } from 'expo';
import * as SecureStore from 'expo-secure-store';
import {
  createMMKV,
  deleteMMKV,
  existsMMKV,
  useMMKVBoolean,
  useMMKVNumber,
  useMMKVObject,
  useMMKVString,
  type MMKV,
} from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

import { Platform } from '@/services/native/native';
import { logger } from '@/utils/logger';

const MMKV_STORAGE_ID = 'logistics_app_storage';
const MMKV_ENCRYPTION_KEY_NAME = 'ryno.mmkv.encryption_key.v1';
const MMKV_KEY_BYTES = 32;
const KEY_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export const SECURE_STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

const memoryStore = new Map<string, string>();
const memoryListeners = new Set<(key: string) => void>();

function notifyMemoryListeners(key: string): void {
  for (const listener of memoryListeners) {
    try {
      listener(key);
    } catch {}
  }
}

function fillSecureRandomBytes(bytes: Uint8Array): boolean {
  if (Platform.OS !== 'web' && requireOptionalNativeModule('ExpoCrypto') != null) {
    try {
      // Lazy-load so an older native binary without ExpoCrypto doesn't crash at module evaluation.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const expoCrypto = require('expo-crypto') as typeof import('expo-crypto');
      bytes.set(expoCrypto.getRandomBytes(bytes.length));
      return true;
    } catch (error) {
      logger.warn('Failed to generate random bytes via expo-crypto; falling back', error);
    }
  }
  const cryptoObj = (
    globalThis as { crypto?: { getRandomValues?: (array: Uint8Array) => Uint8Array } }
  ).crypto;
  if (typeof cryptoObj?.getRandomValues === 'function') {
    cryptoObj.getRandomValues(bytes);
    return true;
  }
  return false;
}

function generateMmkvEncryptionKey(): string {
  const bytes = new Uint8Array(MMKV_KEY_BYTES);
  if (!fillSecureRandomBytes(bytes)) {
    let seed =
      Date.now() ^ (typeof performance !== 'undefined' ? Math.floor(performance.now() * 1000) : 0);
    for (let i = 0; i < MMKV_KEY_BYTES; i += 1) {
      seed =
        (Math.imul(seed ^ (i * 0x9e3779b1), 0x45d9f3b) ^ Math.floor(Math.random() * 0xffffffff)) >>>
        0;
      bytes[i] = (seed ^ (seed >>> 16) ^ Math.floor(Math.random() * 256)) & 0xff;
    }
  }
  let key = '';
  for (let i = 0; i < MMKV_KEY_BYTES; i += 1) {
    key += KEY_ALPHABET[bytes[i] & 63];
  }
  return key;
}

function getOrCreateMmkvEncryptionKey(): { key: string; created: boolean } | null {
  try {
    const existing = SecureStore.getItem(MMKV_ENCRYPTION_KEY_NAME, SECURE_STORE_OPTIONS);
    if (existing && existing.length > 0 && existing.length <= MMKV_KEY_BYTES) {
      return { key: existing, created: false };
    }
    const generated = generateMmkvEncryptionKey();
    SecureStore.setItem(MMKV_ENCRYPTION_KEY_NAME, generated, SECURE_STORE_OPTIONS);
    return { key: generated, created: true };
  } catch (error) {
    logger.warn('Failed to load or persist MMKV encryption key in SecureStore', error);
    return null;
  }
}

function createEncryptedNativeStorage(): MMKV | null {
  try {
    const keyResult = getOrCreateMmkvEncryptionKey();
    if (!keyResult) return null;
    const { key, created } = keyResult;
    if (created && existsMMKV(MMKV_STORAGE_ID)) {
      try {
        // Migrate pre-existing plaintext MMKV file to AES-256 in place without losing state.
        const legacy = createMMKV({
          id: MMKV_STORAGE_ID,
          recoveryStrategy: 'recover-on-error',
        });
        legacy.encrypt(key, 'AES-256');
        return legacy;
      } catch (migrateError) {
        logger.warn('Failed to migrate existing MMKV store; recreating encrypted', migrateError);
        deleteMMKV(MMKV_STORAGE_ID);
      }
    }
    return createMMKV({
      id: MMKV_STORAGE_ID,
      encryptionKey: key,
      encryptionType: 'AES-256',
      recoveryStrategy: 'recover-on-error',
    });
  } catch (error) {
    logger.warn('Failed to initialize encrypted MMKV storage', error);
    return null;
  }
}

export const storage: MMKV = (function () {
  if (Platform.OS !== 'web') {
    const nativeMmkv = createEncryptedNativeStorage();
    if (nativeMmkv) return nativeMmkv;
  }
  return {
    getString: (key: string) => memoryStore.get(key),
    set: (key: string, value: string | boolean | number | ArrayBuffer) => {
      memoryStore.set(key, String(value));
      notifyMemoryListeners(key);
    },
    remove: (key: string) => {
      const removed = memoryStore.delete(key);
      if (removed) notifyMemoryListeners(key);
      return removed;
    },
    clearAll: () => {
      const keys = Array.from(memoryStore.keys());
      memoryStore.clear();
      for (const key of keys) notifyMemoryListeners(key);
    },
    getAllKeys: () => Array.from(memoryStore.keys()),
    getBoolean: (key: string) => {
      const v = memoryStore.get(key);
      return v === undefined ? undefined : v === 'true';
    },
    getNumber: (key: string) => {
      const v = memoryStore.get(key);
      return v === undefined ? undefined : Number(v);
    },
    getBuffer: () => undefined,
    contains: (key: string) => memoryStore.has(key),
    addOnValueChangedListener: (listener: (key: string) => void) => {
      memoryListeners.add(listener);
      return {
        remove: () => {
          memoryListeners.delete(listener);
        },
      };
    },
    encrypt: () => {},
    decrypt: () => {},
    trim: () => {},
    isEncrypted: false,
  } as unknown as MMKV;
})();

export function getItem<T>(key: string): T | null {
  const value = storage.getString(key);
  return value ? JSON.parse(value) || null : null;
}

export async function setItem<T>(key: string, value: T): Promise<void> {
  storage.set(key, JSON.stringify(value));
}

export async function removeItem(key: string): Promise<void> {
  storage.remove(key);
}

export const kvStorage = {
  getString: (key: string): string | null => {
    try {
      return storage.getString(key) ?? null;
    } catch {
      return null;
    }
  },

  setString: (key: string, value: string): void => {
    try {
      storage.set(key, value);
    } catch {}
  },

  delete: (key: string): void => {
    try {
      storage.remove(key);
    } catch {}
  },

  getBoolean: (key: string): boolean | undefined => {
    try {
      return storage.getBoolean(key);
    } catch {
      return undefined;
    }
  },

  setBoolean: (key: string, value: boolean): void => {
    try {
      storage.set(key, value);
    } catch {}
  },

  clearAll: (): void => {
    try {
      storage.clearAll();
    } catch {}
  },
};

export const mmkvStateStorage: StateStorage = {
  getItem: (name) => kvStorage.getString(name),
  setItem: (name, value) => kvStorage.setString(name, value),
  removeItem: (name) => kvStorage.delete(name),
};

export function useStorageString(key: string) {
  return useMMKVString(key, storage);
}

export function useStorageBoolean(key: string) {
  return useMMKVBoolean(key, storage);
}

export function useStorageNumber(key: string) {
  return useMMKVNumber(key, storage);
}

export function useStorageObject<T>(key: string) {
  return useMMKVObject<T>(key, storage);
}

const TOKEN_KEY = 'auth_session_token';

export const secureStorage = {
  setToken: async (token: string): Promise<void> => {
    if (Platform.OS === 'web') {
      kvStorage.setString(TOKEN_KEY, token);
      return;
    }
    await SecureStore.setItemAsync(TOKEN_KEY, token, SECURE_STORE_OPTIONS);
    kvStorage.delete(TOKEN_KEY);
  },

  getToken: async (): Promise<string | null> => {
    if (Platform.OS === 'web') {
      return kvStorage.getString(TOKEN_KEY);
    }
    try {
      return await SecureStore.getItemAsync(TOKEN_KEY, SECURE_STORE_OPTIONS);
    } catch (error) {
      logger.warn('Failed to read token from SecureStore', error);
      return null;
    }
  },

  removeToken: async (): Promise<void> => {
    kvStorage.delete(TOKEN_KEY);
    if (Platform.OS === 'web') return;
    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY, SECURE_STORE_OPTIONS);
    } catch (error) {
      logger.warn('Failed to delete token from SecureStore', error);
    }
  },
};

export { STORAGE_KEYS } from '@/constants/storage-keys';

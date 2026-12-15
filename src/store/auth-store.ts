import { create } from 'zustand';

import { STORAGE_KEYS } from '@/constants/storage-keys';
import { kvStorage } from '@/services/storage';
import { runSessionCleanups } from '@/utils/session-cleanup';

import { authApi } from '@/services/api/auth';
import { onTokenRefreshed, setUnauthorizedHandler } from '@/services/api/client';
import type { AuthSession, User } from '@/types/api-models';
import {
  getToken,
  getUser,
  removeToken,
  setToken,
  setUser as persistUser,
  type TokenType,
} from '@/services/auth/token-storage';
import { queryClient } from '@/providers/query-provider';

import { useTripStore } from './trip-store';

type AuthState = {
  token: TokenType | null;
  status: 'idle' | 'signOut' | 'signIn';
  user: User | null;
  signIn: (session: AuthSession) => void;
  setUser: (user: User) => void;
  signOut: () => void;
  hydrate: () => void;
};

const _useAuthStore = create<AuthState>((set, get) => ({
  status: 'idle',
  token: null,
  user: null,

  signIn: (session) => {
    const token = { accessToken: session.accessToken, refreshToken: session.refreshToken };
    setToken(token);
    persistUser(session.user);
    set({ status: 'signIn', token, user: session.user });
  },

  setUser: (user) => {
    const updated = { ...user, phone: user.phone ?? get().user?.phone ?? null };
    persistUser(updated);
    set({ user: updated });
  },

  signOut: () => {
    const previousUserId = get().user?.id;
    if (previousUserId) kvStorage.delete(`pending_order:${previousUserId}`);
    removeToken();
    persistUser(null);
    queryClient.cancelQueries();
    queryClient.clear();
    kvStorage.delete(STORAGE_KEYS.LAST_GOODS_CATEGORY);
    kvStorage.delete(STORAGE_KEYS.LAST_PAYMENT_MODE);
    kvStorage.setString(STORAGE_KEYS.RECENT_ADDRESSES, JSON.stringify([]));
    runSessionCleanups();
    useTripStore.getState().reset();
    set({ status: 'signOut', token: null, user: null });
  },

  hydrate: () => {
    const token = getToken();
    const user = getUser();
    if (token && user) set({ status: 'signIn', token, user });
    else get().signOut();
  },
}));

export const useAuthStore = _useAuthStore;

export const signOut = () => _useAuthStore.getState().signOut();

export function logOut(allSessions = false) {
  const accessToken = getToken()?.accessToken ?? _useAuthStore.getState().token?.accessToken;
  if (accessToken) void authApi.endSession(accessToken, allSessions);
  signOut();
}
export const hydrateAuth = () => _useAuthStore.getState().hydrate();

onTokenRefreshed(() => {
  const refreshed = getToken();
  if (refreshed && _useAuthStore.getState().status === 'signIn') {
    _useAuthStore.setState({ token: refreshed });
  }
});

setUnauthorizedHandler(() => {
  if (_useAuthStore.getState().status === 'signIn') signOut();
});

export function getDisplayName(user: User | null): string {
  return user?.name?.trim() || '';
}

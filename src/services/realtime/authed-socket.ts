import { NitroWebSocket } from 'react-native-nitro-websockets';

import { WS_URL } from '@/constants/env';
import { onTokenRefreshed, refreshSessionToken } from '@/services/api/client';
import { getToken } from '@/services/auth/token-storage';
import { AppState } from '@/services/native/native';

const RECONNECT_BASE_MS = 1_000;
const RECONNECT_MAX_MS = 30_000;
const PING_EVERY_MS = 30_000;
const UNAUTHORIZED = 4401;

export interface AuthedSocketHandlers<E> {
  onEvent: (event: E) => void;
  /** True once the server has sent its first event (auth accepted), false whenever it drops. */
  onLiveChange?: (live: boolean) => void;
  /** Stop reconnecting after this event (e.g. the chat was closed). */
  isFinal?: (event: E) => boolean;
  /** Called once when a final event ends the subscription (caller should stop fallback polling). */
  onFinal?: (event: E) => void;
}

/**
 * A backend WebSocket at `${WS_URL}${path}`: sends `{"type":"auth","token":…}` on open (the server
 * wants it within 10 s), pings every 30 s, reconnects with backoff, re-auths after a token refresh
 * and retries once with a refreshed token when closed as unauthorized. Returns unsubscribe.
 */
export function subscribeAuthedSocket<E extends { type: string }>(
  path: string,
  handlers: AuthedSocketHandlers<E>,
): () => void {
  let socket: NitroWebSocket | null = null;
  let retries = 0;
  let stopped = false;
  let live = false;
  let authRetried = false;
  let authRefreshing = false;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;

  const setLive = (next: boolean) => {
    if (live === next) return;
    live = next;
    handlers.onLiveChange?.(next);
  };

  const clearPing = () => {
    if (pingTimer) clearInterval(pingTimer);
    pingTimer = null;
  };

  const scheduleReconnect = () => {
    if (stopped || reconnectTimer) return;
    const delay = Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** retries);
    retries += 1;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, delay);
  };

  const connect = () => {
    const token = getToken()?.accessToken;
    if (stopped || !WS_URL || !token) return;
    const ws = new NitroWebSocket(`${WS_URL}${path}`);
    socket = ws;

    ws.onopen = () => {
      if (stopped || socket !== ws) return;
      ws.send(JSON.stringify({ type: 'auth', token }));
      clearPing();
      pingTimer = setInterval(() => {
        if (ws.readyState === 'OPEN') ws.send(JSON.stringify({ type: 'ping' }));
      }, PING_EVERY_MS);
    };
    ws.onmessage = (message) => {
      if (stopped || socket !== ws || message.isBinary) return;
      let event: E;
      try {
        event = JSON.parse(message.data) as E;
      } catch {
        return;
      }
      if (
        !event ||
        typeof event.type !== 'string' ||
        event.type === 'error' ||
        event.type === 'pong' ||
        event.type === 'reauthenticated'
      ) {
        return;
      }
      retries = 0;
      authRetried = false;
      if (handlers.isFinal?.(event)) {
        stopped = true;
        clearPing();
        if (reconnectTimer) {
          clearTimeout(reconnectTimer);
          reconnectTimer = null;
        }
        handlers.onEvent(event);
        handlers.onFinal?.(event);
        setLive(false);
        const current = socket;
        socket = null;
        current?.close(1000, 'Final');
        return;
      }
      setLive(true);
      handlers.onEvent(event);
    };
    ws.onclose = (event) => {
      if (socket !== ws) return;
      socket = null;
      clearPing();
      setLive(false);
      if (stopped) return;
      if (event.code !== UNAUTHORIZED) {
        scheduleReconnect();
      } else if (!authRetried) {
        authRetried = true;
        authRefreshing = true;
        void refreshSessionToken()
          .then((refreshedToken) => {
            if (refreshedToken && !stopped && !socket) connect();
          })
          .finally(() => {
            authRefreshing = false;
          });
      }
    };
    ws.onerror = () => {};
  };

  const stopListening = onTokenRefreshed((accessToken) => {
    const ws = socket;
    if (!stopped && ws && ws.readyState === 'OPEN') {
      ws.send(JSON.stringify({ type: 'auth', token: accessToken }));
    }
  });

  // Recover immediately when returning from background: skip backoff wait or probe open sockets.
  const appStateSub = AppState.addEventListener('change', (nextState) => {
    if (nextState !== 'active' || stopped) return;
    retries = 0;
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
      if (!socket) {
        connect();
        return;
      }
    }
    const ws = socket;
    if (!ws) {
      if (!authRefreshing) connect();
      return;
    }
    if (ws.readyState === 'OPEN') {
      try {
        ws.send(JSON.stringify({ type: 'ping' }));
      } catch {
        socket = null;
        clearPing();
        setLive(false);
        try {
          ws.close(1000, 'Stale');
        } catch {}
        connect();
      }
      return;
    }
    if (ws.readyState !== 'CONNECTING') {
      socket = null;
      clearPing();
      setLive(false);
      try {
        ws.close(1000, 'Stale');
      } catch {}
      connect();
    }
  });

  connect();

  return () => {
    stopped = true;
    stopListening();
    appStateSub.remove();
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = null;
    clearPing();
    const ws = socket;
    socket = null;
    ws?.close(1000, 'Unsubscribed');
  };
}

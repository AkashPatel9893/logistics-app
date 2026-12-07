import { NitroWebSocket } from 'react-native-nitro-websockets';

import { WS_URL } from '@/constants/env';
import { onTokenRefreshed, refreshSessionToken } from '@/services/api/client';
import { getToken } from '@/services/auth/token-storage';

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
      if (event.type === 'error' || event.type === 'pong') return;
      retries = 0;
      authRetried = false;
      setLive(true);
      handlers.onEvent(event);
      if (handlers.isFinal?.(event)) {
        stopped = true;
        setLive(false);
      }
    };
    ws.onclose = (event) => {
      if (socket !== ws) return;
      socket = null;
      clearPing();
      setLive(false);
      if (event.code !== UNAUTHORIZED) {
        scheduleReconnect();
      } else if (!authRetried && !stopped) {
        authRetried = true;
        void refreshSessionToken().then((refreshedToken) => {
          if (refreshedToken && !stopped) connect();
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

  connect();

  return () => {
    stopped = true;
    stopListening();
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = null;
    clearPing();
    const ws = socket;
    socket = null;
    ws?.close(1000, 'Unsubscribed');
  };
}

import { NitroWebSocket } from 'react-native-nitro-websockets';

import { WS_URL } from '@/constants/env';
import { onTokenRefreshed, refreshSessionToken } from '@/services/api/client';
import { getToken } from '@/services/auth/token-storage';
import { AppState } from '@/services/native/native';

import type { LiveSocketEta, RawSocketEta, TripLiveUpdate, TripSocketEvent } from './events';

type Listener = (update: TripLiveUpdate) => void;

const RECONNECT_BASE_MS = 1_000;
const RECONNECT_MAX_MS = 30_000;
const PING_EVERY_MS = 30_000;
const UNAUTHORIZED = 4401;
const FINAL_STATUSES = new Set([
  'DELIVERED',
  'CANCELLED',
  'FAILED',
  'DELIVERY_FAILED',
  'COMPLETED',
]);
const DATA_EVENT_TYPES = new Set(['snapshot', 'location', 'eta', 'trip_status']);

function parseEta(raw: RawSocketEta | null | undefined): LiveSocketEta | null {
  if (!raw) return null;
  const seconds = Number(raw.eta_seconds);
  const meters = Number(raw.distance_meters);
  if (!Number.isFinite(seconds) || !Number.isFinite(meters)) return null;
  const parsedTime = raw.computed_at ? Date.parse(raw.computed_at) : Number.NaN;
  const targetStopSequence =
    raw.target_stop_sequence != null && Number.isFinite(Number(raw.target_stop_sequence))
      ? Number(raw.target_stop_sequence)
      : null;
  return {
    seconds,
    meters,
    targetStopSequence,
    computedAt: Number.isFinite(parsedTime) ? parsedTime : Date.now(),
  };
}

function parseHeading(raw: unknown): number | null {
  if (raw == null || raw === '') return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0 || value > 360) return null;
  return value % 360;
}

function toUpdates(event: TripSocketEvent): TripLiveUpdate[] {
  switch (event.type) {
    case 'snapshot': {
      const updates: TripLiveUpdate[] = [];
      if (event.driver_location) {
        const latitude = Number(event.driver_location.latitude);
        const longitude = Number(event.driver_location.longitude);
        if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
          updates.push({
            kind: 'position',
            heading: parseHeading(event.driver_location.heading),
            recordedAt: event.driver_location.recorded_at,
            stale: Boolean(event.driver_location.stale),
            position: { latitude, longitude },
          });
        }
      }
      const eta = parseEta(event.eta);
      if (eta) updates.push({ kind: 'eta', eta });
      return updates;
    }
    case 'location': {
      const latitude = Number(event.latitude);
      const longitude = Number(event.longitude);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
      return [
        {
          kind: 'position',
          heading: parseHeading(event.heading),
          recordedAt: event.recorded_at,
          stale: false,
          position: { latitude, longitude },
        },
      ];
    }
    case 'eta': {
      const eta = parseEta(event);
      return eta ? [{ kind: 'eta', eta }] : [];
    }
    case 'trip_status':
      return [{ kind: 'status', status: event.status }];
    default:
      return [];
  }
}

export function subscribeToTrip(tripId: string, listener: Listener): () => void {
  let socket: NitroWebSocket | null = null;
  let retries = 0;
  let stopped = false;
  let authRetried = false;
  let authRefreshing = false;
  let lastSnapshotStatus: string | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;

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
    const ws = new NitroWebSocket(`${WS_URL}/trips/${tripId}`);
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
      try {
        const event = JSON.parse(message.data) as TripSocketEvent;
        // Never reset backoff/authRetried on error, pong, or reauthenticated control frames.
        if (!DATA_EVENT_TYPES.has(event.type)) return;
        retries = 0;
        authRetried = false;

        for (const update of toUpdates(event)) {
          listener(update);
        }

        if (event.type === 'snapshot') {
          const snapStatus = event.trip?.status ?? null;
          if (snapStatus) {
            const isTerminal = FINAL_STATUSES.has(snapStatus);
            if (isTerminal || (lastSnapshotStatus !== null && snapStatus !== lastSnapshotStatus)) {
              listener({ kind: 'status', status: snapStatus });
            }
            lastSnapshotStatus = snapStatus;
            if (isTerminal) stopped = true;
          }
        } else if (event.type === 'trip_status') {
          lastSnapshotStatus = event.status;
          if (FINAL_STATUSES.has(event.status)) stopped = true;
        }
      } catch {}
    };
    ws.onclose = (event) => {
      if (socket !== ws) return;
      socket = null;
      clearPing();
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

  // The backend closes a socket with 4401 once its access token is no longer valid; sending the new
  // token in-band keeps the socket open without a reconnect.
  const stopListening = onTokenRefreshed((accessToken) => {
    const ws = socket;
    if (!stopped && ws && ws.readyState === 'OPEN') {
      ws.send(JSON.stringify({ type: 'auth', token: accessToken }));
    }
  });

  // Recover immediately when returning from background (e.g. a UPI app): drop backoff wait or probe
  // an open socket with an immediate ping so half-open TCP links fail fast and reconnect.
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

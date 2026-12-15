import { fetch } from 'react-native-nitro-fetch';

import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '@/constants/env';
import { getSelectedLanguage } from '@/lib/i18n';

import { getSessionVersion, getToken, setRefreshedToken } from '@/services/auth/token-storage';
import { parseHttpPayloadError, toApiError } from '@/utils/error';

export interface ApiRequestConfig {
  url?: string;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  params?: Record<string, unknown>;
  data?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeout?: number;
}

const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
  'X-Client-App': 'customer',
} as const;

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

type RefreshOutcome =
  { status: 'ok'; token: string } | { status: 'expired' } | { status: 'transient' };

let refresh: { version: number; promise: Promise<RefreshOutcome> } | null = null;

const tokenRefreshListeners = new Set<(accessToken: string) => void>();

export function onTokenRefreshed(listener: (accessToken: string) => void): () => void {
  tokenRefreshListeners.add(listener);
  return () => {
    tokenRefreshListeners.delete(listener);
  };
}

function formatQueryValue(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return String(value);
  }
  if (value instanceof Date) return value.toISOString();
  return JSON.stringify(value) ?? null;
}

function serializeParams(params: Record<string, unknown>): string {
  const pairs: string[] = [];
  for (const [key, raw] of Object.entries(params)) {
    if (raw === undefined || raw === null) continue;
    const encodedKey = encodeURIComponent(key);
    if (Array.isArray(raw)) {
      for (const item of raw) {
        const formatted = formatQueryValue(item);
        if (formatted !== null) {
          pairs.push(`${encodedKey}=${encodeURIComponent(formatted)}`);
        }
      }
    } else {
      const formatted = formatQueryValue(raw);
      if (formatted !== null) {
        pairs.push(`${encodedKey}=${encodeURIComponent(formatted)}`);
      }
    }
  }
  return pairs.join('&');
}

function buildUrl(url?: string, params?: Record<string, unknown>): string {
  const path = url ?? '';
  let fullUrl: string;
  if (/^https?:\/\//i.test(path)) {
    fullUrl = path;
  } else {
    const base = API_BASE_URL.replace(/\/+$/, '');
    const suffix = path ? (path.startsWith('/') ? path : `/${path}`) : '';
    fullUrl = `${base}${suffix}`;
  }

  if (!params) return fullUrl;
  const query = serializeParams(params);
  if (!query) return fullUrl;
  const separator = fullUrl.includes('?')
    ? fullUrl.endsWith('?') || fullUrl.endsWith('&')
      ? ''
      : '&'
    : '?';
  return `${fullUrl}${separator}${query}`;
}

function setHeaderCaseInsensitive(
  headers: Record<string, string>,
  name: string,
  value: string,
): void {
  const lower = name.toLowerCase();
  for (const existing of Object.keys(headers)) {
    if (existing.toLowerCase() === lower) {
      delete headers[existing];
    }
  }
  headers[name] = value;
}

function buildRequestHeaders(
  customHeaders?: Record<string, string>,
  accessTokenOverride?: string,
  isFormData = false,
): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Client-App': DEFAULT_HEADERS['X-Client-App'],
    'Accept-Language': getSelectedLanguage(),
  };
  if (!isFormData) {
    headers['Content-Type'] = DEFAULT_HEADERS['Content-Type'];
  }
  const token = getToken();
  if (token?.accessToken) {
    headers.Authorization = `Bearer ${token.accessToken}`;
  }
  if (customHeaders) {
    for (const [key, value] of Object.entries(customHeaders)) {
      if (value !== undefined) {
        setHeaderCaseInsensitive(headers, key, value);
      }
    }
  }
  if (accessTokenOverride) {
    setHeaderCaseInsensitive(headers, 'Authorization', `Bearer ${accessTokenOverride}`);
  }
  return headers;
}

function serializeBody(method: string, data: unknown): BodyInit | undefined {
  if (data === undefined || data === null) return undefined;
  if (method.toUpperCase() === 'GET') return undefined;
  if (typeof data === 'string') return data;
  if (typeof FormData !== 'undefined' && data instanceof FormData) return data;
  if (typeof URLSearchParams !== 'undefined' && data instanceof URLSearchParams) return data;
  if (
    typeof ArrayBuffer !== 'undefined' &&
    (data instanceof ArrayBuffer || ArrayBuffer.isView(data))
  ) {
    return data as BodyInit;
  }
  return JSON.stringify(data);
}

function unwrapData<T>(payload: unknown): T {
  if (payload !== null && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

async function parseResponseBody(res: Response, signal?: AbortSignal): Promise<unknown> {
  if (res.status === 204 || res.status === 205) return null;
  let text: string;
  try {
    text = await res.text();
  } catch (error) {
    throw toApiError(error, signal);
  }
  if (text.trim() === '') return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

async function executeRequest<T>(
  config: ApiRequestConfig,
  accessTokenOverride?: string,
): Promise<T> {
  if (config.signal?.aborted) {
    throw toApiError(config.signal.reason, config.signal);
  }
  const url = buildUrl(config.url, config.params);
  const method = config.method ?? 'GET';
  const isFormData = typeof FormData !== 'undefined' && config.data instanceof FormData;
  const headers = buildRequestHeaders(config.headers, accessTokenOverride, isFormData);
  const body = serializeBody(method, config.data);
  const timeoutMs = config.timeout ?? REQUEST_TIMEOUT_MS;

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body,
      signal: config.signal,
      timeoutMs,
    });
  } catch (error) {
    throw toApiError(error, config.signal);
  }

  const payload = await parseResponseBody(res, config.signal);
  if (!res.ok) {
    throw parseHttpPayloadError(res.status, payload);
  }
  return unwrapData<T>(payload);
}

async function refreshAccessToken(version: number): Promise<RefreshOutcome> {
  const currentToken = getToken();
  if (!currentToken?.refreshToken) return { status: 'expired' };

  try {
    const res = await fetch(buildUrl('/auth/refresh'), {
      method: 'POST',
      headers: DEFAULT_HEADERS,
      body: JSON.stringify({ refresh_token: currentToken.refreshToken }),
      timeoutMs: REQUEST_TIMEOUT_MS,
    });
    if (res.status === 401 || res.status === 403) return { status: 'expired' };
    if (!res.ok) return { status: 'transient' };
    const payload = await parseResponseBody(res);
    const data = unwrapData<Record<string, unknown> | null>(payload);
    const accessToken =
      data !== null && typeof data === 'object' && typeof data.access_token === 'string'
        ? data.access_token
        : null;
    if (accessToken) {
      const refreshToken =
        typeof data?.refresh_token === 'string' && data.refresh_token.length > 0
          ? data.refresh_token
          : currentToken.refreshToken;
      const newToken = { accessToken, refreshToken };
      if (!setRefreshedToken(newToken, version)) return { status: 'transient' };
      tokenRefreshListeners.forEach((listener) => {
        try {
          listener(accessToken);
        } catch {}
      });
      return { status: 'ok', token: accessToken };
    }
    return { status: 'transient' };
  } catch {
    return { status: 'transient' };
  }
}

function refreshSessionWithOutcome(): Promise<RefreshOutcome> {
  const version = getSessionVersion();
  if (!refresh || refresh.version !== version) {
    const pending = refreshAccessToken(version);
    refresh = { version, promise: pending };
    void pending.finally(() => {
      if (refresh?.promise === pending) refresh = null;
    });
  }
  return refresh.promise;
}

export async function refreshSessionToken(): Promise<string | null> {
  const outcome = await refreshSessionWithOutcome();
  return outcome.status === 'ok' ? outcome.token : null;
}

export async function request<T>(config: ApiRequestConfig): Promise<T> {
  const version = getSessionVersion();
  try {
    return await executeRequest<T>(config);
  } catch (error) {
    const apiError = toApiError(error, config.signal);
    const url = config.url ?? '';
    const isAuthEndpoint =
      url.includes('/auth/otp') || url.includes('/auth/refresh') || url.includes('/auth/logout');

    if (apiError.isUnauthorized && !isAuthEndpoint && version === getSessionVersion()) {
      const outcome = await refreshSessionWithOutcome();
      if (version !== getSessionVersion()) throw apiError;
      if (outcome.status === 'ok') {
        try {
          return await executeRequest<T>(config, outcome.token);
        } catch (retryError) {
          const normalized = toApiError(retryError, config.signal);
          if (normalized.isUnauthorized && version === getSessionVersion()) onUnauthorized?.();
          throw normalized;
        }
      }
      if (outcome.status === 'expired') {
        onUnauthorized?.();
      }
    }
    throw apiError;
  }
}

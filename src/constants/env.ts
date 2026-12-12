import { z } from 'zod';

const optionalUrl = z
  .string()
  .trim()
  .transform((v) => (v.length > 0 ? v : null))
  .nullable();

const envSchema = z.object({
  GOOGLE_MAPS_API_KEY: z.string().default(''),
  API_BASE_URL: z.string().default(__DEV__ ? 'http://localhost:8000/api/v1' : ''),
  WS_URL: optionalUrl,
  BUSINESS_ENQUIRY_URL: optionalUrl,
  WEBSITE_URL: optionalUrl,
  ONLINE_PAYMENTS: z.boolean(),
  PREPAID_ONLINE: z.boolean(),
});

export const env = envSchema.parse({
  GOOGLE_MAPS_API_KEY: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '',
  API_BASE_URL: process.env.EXPO_PUBLIC_API_URL ?? (__DEV__ ? 'http://localhost:8000/api/v1' : ''),
  WS_URL: process.env.EXPO_PUBLIC_WS_URL ?? null,
  BUSINESS_ENQUIRY_URL: process.env.EXPO_PUBLIC_BUSINESS_URL ?? null,
  WEBSITE_URL: process.env.EXPO_PUBLIC_WEBSITE_URL ?? null,
  // Easebuzz online payments (Pay now, Pay online after delivery, Add money). Needs the backend
  // endpoints in BACKEND_TODO.md, so it is on in dev builds and off in release builds until then.
  ONLINE_PAYMENTS: process.env.EXPO_PUBLIC_ONLINE_PAYMENTS
    ? process.env.EXPO_PUBLIC_ONLINE_PAYMENTS === 'true'
    : __DEV__,
  // Pay now at booking (payment_method ONLINE). Off until the backend accepts ONLINE on a new
  // order (BACKEND_TODO.md); top-up and paying online after delivery don't need it.
  PREPAID_ONLINE: process.env.EXPO_PUBLIC_PREPAID_ONLINE === 'true',
});

export const API_BASE_URL = env.API_BASE_URL;

export const WS_URL = env.WS_URL;

export const ONLINE_PAYMENTS_ENABLED = env.ONLINE_PAYMENTS;

export const PREPAID_ONLINE_ENABLED = env.ONLINE_PAYMENTS && env.PREPAID_ONLINE;

export const REQUEST_TIMEOUT_MS = 15_000;

export type Env = typeof env;

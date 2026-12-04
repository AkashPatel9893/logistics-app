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
});

export const env = envSchema.parse({
  GOOGLE_MAPS_API_KEY: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '',
  API_BASE_URL: process.env.EXPO_PUBLIC_API_URL ?? (__DEV__ ? 'http://localhost:8000/api/v1' : ''),
  WS_URL: process.env.EXPO_PUBLIC_WS_URL ?? null,
  BUSINESS_ENQUIRY_URL: process.env.EXPO_PUBLIC_BUSINESS_URL ?? null,
});

export const API_BASE_URL = env.API_BASE_URL;

export const WS_URL = env.WS_URL;

export const REQUEST_TIMEOUT_MS = 15_000;

export type Env = typeof env;

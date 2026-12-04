# ADR-0002: Real Backend Data Only (No Misleading Fallbacks)

- **Status:** Accepted
- **Date:** 2026-12-04

## Context

Several API mappers and helpers previously returned silent fallback values (`isServiceable` catching errors to `true`, hardcoded Bengaluru coordinates, dev `sslip.io` / `localhost` URLs, and placeholder strings like `'General Cargo'`, `'Someone'`, `'Driver'`, `'User'`), which could mislead customers when the network failed or backend fields were absent.

## Decision

1. Never fabricate or display misleading fallback data when backend data is missing or a request fails.
2. Surface honest loading, empty, or error states with clear, user-facing copy (e.g., connectivity error on serviceability failure, explicit goods selection before booking, real `driverLocationRecordedAt` timestamps for stale GPS).
3. Gate development defaults (`localhost` API URL) strictly behind `__DEV__`.

## Consequences

- Every value shown to customers reflects real backend state or an explicit honest empty/error message.
- Missing environment variables or backend contract changes fail visibly instead of silently showing wrong data.

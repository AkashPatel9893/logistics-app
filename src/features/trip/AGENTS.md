# `src/features/trip` — Module Manual

## Responsibilities

Owns the end-to-end trip booking flow before an order is created: pickup/drop/multi-stop selection, map pin confirmation, address search & saved addresses, vehicle quotes, coupons/offers, goods & payment selection, and order submission.

## Public Entry Point

Other features may import ONLY from `@/features/trip` (`index.ts`). Never self-import from `@/features/trip` inside this folder.

## Key Invariants & Known Traps

- **No cycle with `orders`:** `trip` may import display widgets (`TripStatusStrip`) and `useCreateOrder` from `@/features/orders`, so `orders` must NEVER import from `trip`. Shared location/navigation helpers (`serviceability.ts`, `map-picker-route.ts`) live in `src/services/`.
- **Goods selection required:** Do not silently submit placeholder goods (`'General Cargo'`). Require explicit goods selection before calling `ordersApi.create`.
- **Serviceability checks:** Always use `@/services/location/serviceability` (`isServiceable` / `alertNotServiceable`). Never treat network failures as serviceable.
- **Session cleanup:** `recent-addresses.ts` registers its in-memory cache reset via `registerSessionCleanup` in `@/utils/session-cleanup` so `auth-store` never imports from `trip`.
- **State ownership:** Shared booking draft lives in `@/store/trip-store`; keep transient form/search UI state local to screens or focused hooks (`use-map-place-search.ts`).

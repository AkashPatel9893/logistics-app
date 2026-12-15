# `src/features/orders` — Module Manual

## Responsibilities

Owns active and historical orders, live driver tracking (WebSocket + polling fallback), order chat, tips, invoices, goods claims, ratings, cancellation, rebooking, and active-order docks/strips.

## Public Entry Point

Other features (`home`, `account`, `support`, `trip`, `wallet`, `shared-tracking`) and `providers/tabs-layout.tsx` may import ONLY from `@/features/orders` (`index.ts`). Never self-import from `@/features/orders` inside this folder.

## Key Invariants & Known Traps

- **Zero dependency on `trip`:** Never import from `@/features/trip` here (would create an `orders <-> trip` cycle). Shared server data (the vehicle catalog, road routes) comes from `@/queries/*`.
- **10Hz gliding marker isolation:** `GlidingDriverMarker` in `components/tracking-map.tsx` MUST remain wrapped in `asMapLayer(...)` so 10Hz GPS interpolation never re-renders the map camera, polyline, or static markers.
- **Stale GPS purity:** `StaleLocationBanner` in `components/tracking-sheet-content.tsx` uses `useNow(30_000)` only while `locationStale` is true — never call `Date.now()` directly during render (breaks React Compiler purity).
- **Pure components:** All navigation (`useActiveOrderNavigation`) and order mutations/queries (`use-order-actions.ts`) live in `hooks/` or `screens/`, never in `components/`.
- **Real backend data only:** Never fabricate driver names, sender names, or fare amounts when absent from backend responses.

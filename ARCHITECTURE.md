# Architecture — `logistics-app` (Customer App)

This codebase follows a strict, unidirectional, feature-based architecture with automated static guardrails (`scripts/check-architecture.mjs` + ESLint `no-restricted-imports`).

## Dependency Direction

Arrows flow **downward only** (zero cycles, zero upward inversions):

```text
src/app/ (thin ~3-5 line Expo Router routes & layouts)
  └──► src/providers/ (root providers, nav shell, splash/auth gates)
  └──► src/features/<feature>/ (domain-isolated vertical slices)
         └──► src/components/{ui,layout,media,feedback}/
         └──► src/theme/
         └──► src/hooks/
         └──► src/store/ (global cross-feature Zustand stores)
         └──► src/queries/ (React Query hooks shared by 2+ features: vehicle catalog, road route)
         └──► src/services/ (HTTP client, storage, realtime, location, native, push, navigation)
                └──► src/constants/ | src/utils/ | src/types/
```

## Placement Decision Tree

1. **Expo Router route or layout?** → `src/app/` (max ~5 lines; re-export only; zero `useState`, `useEffect`, styling, or API calls).
2. **Root providers, navigation shell, auth/splash gate, or push host?** → `src/providers/`.
3. **Domain-specific screen, component, hook, API/query, or local store?** → `src/features/<feature>/{screens,components,hooks,api,store}/`.
4. **Domain-agnostic reusable UI?** → `src/components/{ui,layout,media,feedback}/`.
5. **Client state shared by 2+ features or root shell?** → `src/store/` (small focused store; atomic selectors only). **A server query (React Query hook) shared by 2+ features that would otherwise import each other?** → `src/queries/` (e.g. `useVehicleCatalog`, `useRoadRoute`, used by trip, orders and home).
6. **Side-effectful infra / native / HTTP / storage / realtime / location?** → `src/services/<domain>/`.
7. **100% pure helper (no React, no side effects)?** → `src/utils/`.
8. **Static env, query-key factory, storage keys, or static `require()` asset map?** → `src/constants/` (keep heavy `require()` maps in dedicated modules like `vehicle-images.ts`, never in `storage-keys.ts`).
9. **Shared cross-domain TypeScript types?** → `src/types/`.

## Non-Negotiable Rules

1. **Zero cycles & zero upward inversions:** Lower layers (`components/`, `theme/`, `hooks/`, `store/`, `queries/`, `services/`, `constants/`, `utils/`, `types/`) must NEVER import from `features/` or `app/`. `features/` must NEVER import from `app/`.
2. **Narrow cross-feature boundaries:** Cross-feature imports go ONLY via `@/features/<other>` (`index.ts`), `@/store/*`, `@/queries/*`, `@/services/*`, or `@/types/*`. Never deep-import `@/features/<other>/(components|hooks|api|store)/*`. Only create `index.ts` for features consumed by other features (`orders`, `trip`, `auth`, `wallet`), and never self-import from your own `index.ts`.
3. **No raw `react-native` UI primitives in `features/` or `app/`:** Always use `@/components/{ui,layout,media,feedback}/*` wrappers.
4. **Pure feature `components/`:** No `expo-router`, no `@/services/navigation`, and no direct `*/api/*` runtime imports inside `features/*/components/`.
5. **No 1:1 `useXxxScreen` God Hooks:** Extract cohesive, single-purpose hooks (e.g., `use-map-place-search`, `use-rebook`) and plain functions for stateless actions.
6. **Real Backend Data Only (No Misleading Fallbacks):** Never invent fake or misleading fallback data when backend data is missing or loading. Render honest loading, empty, or error states with clear copy.
7. **Compiler, Store, Styling & Typing Hygiene:**
   - Atomic Zustand selectors (`useAuthStore((s) => s.user)`).
   - React Compiler is enabled — avoid manual `useCallback`/`useMemo` outside native/worklet boundaries or profiled bottlenecks.
   - Zero `any` / `@ts-ignore`, zero hardcoded hex colors in `features/` (use `src/theme/`), zero unguarded `console.*` (use `src/utils/logger.ts`).
   - `.tsx` file size budget: soft cap `300` LOC, hard cap `400` LOC.
   - Filename casing: `kebab-case` everywhere.

## Mandatory Verification Commands

Run all four before every commit or PR:

```bash
pnpm run arch:check:strict
pnpm run typecheck
pnpm run lint:strict
pnpm run format:check
```

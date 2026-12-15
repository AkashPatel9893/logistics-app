# Changelog

## Unreleased — Feature-Based Architecture Refactor (`logistics-app`)

- **Phase 0 (Guardrails & Dead Code):** Removed orphan files (`src/features/auth/types.ts`, `src/lib/api/index.ts`), added `__DEV__`-gated `src/utils/logger.ts`, and introduced zero-dependency `scripts/check-architecture.mjs` (`arch:check` & `arch:check:strict`).
- **Phase 1 (Shared Foundation):** Established `src/constants/` (`env.ts`, `query-keys.ts`, `storage-keys.ts`, isolated `vehicle-images.ts`), `src/theme/`, `src/utils/`, `src/types/`, and `src/store/`; eliminated all 3 `auth-store -> features/trip` upward layer inversions via `registerSessionCleanup`.
- **Phase 2 (Services & Providers):** Migrated `src/lib/*` into `src/services/{api,auth,storage,realtime,location,notifications,navigation,native}/`, extracted all 3 fat `src/app/` layouts and `query-provider` / `push-notification-host` into `src/providers/`, and reduced every `src/app/` file to ~3-5 lines.
- **Phase 3 (Design System Split):** Split flat `src/components/ui/` and root `src/components/*` into `src/components/{ui,layout,media,feedback}/` with cycle-free category barrels.
- **Phase 4 (Feature Normalization):** Normalized all 8 features (`auth`, `account`, `home`, `orders`, `shared-tracking`, `support`, `trip`, `wallet`) with `screens/` and colocated `api/` folders, removed `src/queries/`, and collapsed all 26 deep cross-feature imports into narrow public barrels (`orders`, `trip`, `auth`, `wallet`).
- **Phase 5 (Pure Feature Components):** Decoupled all navigation (`3`) and runtime API/query (`11`) imports from `src/features/*/components/`.
- **Phase 6 (Decomposition, Tokens & Strict Typing):** Decomposed `app-map-view.tsx` and `empty-state-artworks.tsx` below 400 LOC, tokenized all 33 hardcoded feature hex colors into `src/theme/colors.ts`, and eliminated all 67 explicit `any` usages.
- **Phase 7 (Strict Enforcement & Docs):** Enforced strict `no-restricted-imports` boundaries in `eslint.config.js` and added `ARCHITECTURE.md`, `AGENTS.md`, and `CHANGELOG.md`.

# ADR-0001: Feature-Based Architecture & Deterministic Guardrails

- **Status:** Accepted
- **Date:** 2026-12-04

## Context

As the customer app grew to 260+ files across 8 features, cross-feature deep imports (`26`), upward layer inversions (`auth-store -> features/trip`), fat Expo Router layout files, and mixed presentational/API components made changes harder to review and risky for AI-assisted workflows.

## Decision

1. Enforce a strict unidirectional dependency graph: `app -> providers/features -> components/theme/hooks/store/services -> constants/utils/types`.
2. Keep `src/app/` files as thin ~3-5 line re-exports; move provider wiring and navigation shells into `src/providers/`.
3. Split shared components into `src/components/{ui,layout,media,feedback}/` and ban raw `react-native` UI primitives in `features/` and `app/`.
4. Colocate feature screens (`screens/`) and API/query hooks (`api/`), exposing narrow `index.ts` barrels ONLY for features consumed by other features (`orders`, `trip`, `auth`, `wallet`).
5. Enforce all rules mechanically via `scripts/check-architecture.mjs` (`pnpm run arch:check:strict`), ESLint `no-restricted-imports`, and Husky `.husky/pre-commit` + `.husky/pre-push`.

## Consequences

- Zero cycles, zero upward inversions, zero deep cross-feature imports, and zero explicit `any` are guaranteed on every commit.
- Future refactors or AI agents cannot silently reintroduce architectural drift.

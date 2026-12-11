# AGENTS.md — Contributor & LLM Rulebook (`logistics-app`)

## Context Routing (Read On Demand)

- **Full architecture & placement tree:** [ARCHITECTURE.md](./ARCHITECTURE.md)
- **Shared UI & theme catalog (check before creating UI):** [src/components/CATALOG.md](./src/components/CATALOG.md)
- **Architecture Decision Records (do not undo without a new ADR):** `docs/adr/`
- **Local module manuals:**
  - Before changing `src/features/trip/`, read [src/features/trip/AGENTS.md](./src/features/trip/AGENTS.md).
  - Before changing `src/features/orders/`, read [src/features/orders/AGENTS.md](./src/features/orders/AGENTS.md).

## Non-Negotiable Rules

- **Routes (`src/app/`):** Thin ~3-5 line re-exports ONLY. No hooks, state, styling, or API calls.
- **Unidirectional imports:** `app -> providers/features -> components/theme/hooks/store/services -> constants/utils/types`.
- **Cross-feature imports:** Import only from `@/features/<other>` (`index.ts`), `@/store/*`, `@/queries/*`, `@/services/*`, or `@/types/*`. Never deep-import another feature's internals.
- **UI primitives:** Never import `View`, `Text`, `Pressable`, `TouchableOpacity`, `ScrollView`, `FlatList`, `Image`, `TextInput`, `Modal`, or `ActivityIndicator` directly from `react-native` inside `src/features/` or `src/app/`. Use `@/components/{ui,layout,media,feedback}`.
- **Pure feature `components/`:** No `expo-router`, `@/services/navigation`, or runtime `*/api/*` imports inside `src/features/*/components/`.
- **Real data only:** Never fabricate or show misleading fallback data. Use real backend responses and handle loading, empty, and error states honestly.
- **Typing & hygiene:** Strict TypeScript (zero `any`, zero `@ts-ignore`), semantic theme tokens from `@/theme` (zero hex literals in `features/`), `__DEV__`-gated `logger` from `@/utils/logger` (zero bare `console.*`), `kebab-case` filenames, max 400 LOC per `.tsx` file.

## Dependencies & Release Classification

- **Human approval required** before adding or upgrading any package in `package.json`.
- **Classify every dependency/config change:**
  - **JS-only:** Compatible with existing native binary (OTA-safe).
  - **Native-runtime-affecting:** Touches `android/`, `ios/`, `app.config.ts` plugins, or native modules → requires a new dev/production binary before verification or release.

## Verification & Evidence Policy

- **Never hide skipped checks:** Report explicitly what passed, what failed, and what was not run (e.g., device/emulator QA). "Not run" is never "passed."
- **Mandatory static gate (enforced by `.husky/pre-commit` & `.husky/pre-push`):**

```bash
pnpm run arch:check:strict
pnpm run typecheck
pnpm run lint:strict
pnpm run format:check
```

## Mandatory Checkpoint Logging (`../checkpoint.md`)

Every agent, subagent, or API working in this repository **MUST** maintain shared context in `/Users/akash/Desktop/main/ryno/checkpoint.md` (`../checkpoint.md`):

- **Read first:** Check `../checkpoint.md` before starting work to pick up cross-repo context and active decisions.
- **Always log your work:** Before finishing, pausing, or handing off, append a new entry (`CP-YYYYMMDD-NNN`) at the bottom of `../checkpoint.md` (summary, files touched, API/contract impact, verification run, handoff notes).
- **Strict append-only — never edit others' work:** Always **add** a new entry at the bottom. **NEVER edit, rewrite, reorder, or delete** any entry not authored by you in the same session (to follow up on or supersede another agent's entry, append a new entry referencing `Follows up on: CP-...`).
- **No secrets or PII** in `../checkpoint.md`.

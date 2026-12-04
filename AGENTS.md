# AGENTS.md — Contributor & LLM Rulebook (`logistics-app`)

Read `ARCHITECTURE.md` before creating or moving files.

## Quick Rules

- **Routes (`src/app/`):** Thin ~3-5 line re-exports ONLY. No hooks, state, styling, or API calls.
- **Unidirectional imports:** `app -> providers/features -> components/theme/hooks/store/services -> constants/utils/types`.
- **Cross-feature imports:** Import only from `@/features/<other>` (`index.ts`), `@/store/*`, `@/services/*`, or `@/types/*`. Never deep-import another feature's internals.
- **UI primitives:** Never import `View`, `Text`, `Pressable`, `TouchableOpacity`, `ScrollView`, `FlatList`, `Image`, `TextInput`, `Modal`, or `ActivityIndicator` directly from `react-native` inside `src/features/` or `src/app/`. Use `@/components/{ui,layout,media,feedback}`.
- **Pure feature `components/`:** No `expo-router`, `@/services/navigation`, or runtime `*/api/*` imports inside `src/features/*/components/`.
- **Real data only:** Never fabricate or show misleading fallback data. Use real backend responses and handle loading, empty, and error states honestly.
- **Typing & hygiene:** Strict TypeScript (zero `any`, zero `@ts-ignore`), semantic theme tokens from `@/theme` (zero hex literals in `features/`), `__DEV__`-gated `logger` from `@/utils/logger` (zero bare `console.*`), `kebab-case` filenames, max 400 LOC per `.tsx` file.

## Mandatory Verification Gate (Exit Code 0 Required)

```bash
pnpm run arch:check:strict
pnpm run typecheck
pnpm run lint:strict
pnpm run format:check
```

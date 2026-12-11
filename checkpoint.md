# `logistics-app` Checkpoint Log (`checkpoint.md`)

> **MANDATORY REPO CONTEXT LOG — READ BEFORE STARTING, APPEND BEFORE FINISHING**
>
> Every AI agent, subagent, automated workflow, or API-driven coding session working inside `logistics-app` **MUST** follow these non-negotiable rules:
>
> 1. **Read First:** Before starting work, read the latest entries below to pick up current branch state, UI/design decisions, bug fixes, and open blockers in `logistics-app`.
> 2. **Always Log Your Work:** Before finishing a task, pausing, or handing off, append a new structured entry at the bottom of `./checkpoint.md` (work summary, files touched, API/contract impact, verification run, open blockers/handoff notes).
> 3. **STRICT APPEND-ONLY — NEVER EDIT ANOTHER AGENT'S WORK:**
>    - **ALWAYS ADD** a new entry at the **bottom** of this file with a unique Checkpoint ID (`CP-YYYYMMDD-NNN`).
>    - **DO NOT edit, rewrite, shorten, reorder, or delete** any entry that you did not author yourself.
>    - You may only update your **own** entry from the **same** active run/session (e.g., `IN_PROGRESS` → `DONE`). To fix, continue, or supersede an earlier entry, **append a new entry** referencing `Follows up on: CP-...`.
> 4. **No Secrets or PII:** Never write tokens, passwords, private keys, OTPs, or customer personal data into this file.

---

## Entry Template (Copy & Append at Bottom)

```markdown
***

## CP-YYYYMMDD-NNN — <Short Task Title>

- **Timestamp:** YYYY-MM-DD HH:MM TZ
- **Agent / API / Author:** <Agent name, model, or API caller + conversation/run ID if available>
- **Branch:** <e.g., refactor_codebase>
- **Status:** `IN_PROGRESS` | `DONE` | `BLOCKED` | `AUDIT_ONLY`
- **Follows up on:** <`None` or `CP-...`>
- **Work Summary:**
  - <Concrete bullets of what was done or found>
- **Files Touched / Created:**
  - `<path/to/file>` — <brief note>
- **API / Schema / Contract Impact:** <`None` or exact endpoints/fields affected>
- **Verification Run:** <Exact commands/tests run and pass/fail results; state explicitly if not run>
- **Open Blockers / Handoff Notes:** <What the next agent/developer needs to know>
```

---

## CP-20261211-001 — Customer App UI Consistency, Multi-Device QA, WhatsApp Design Updates & Bug Fixes (Seeded Baseline)

- **Timestamp:** 2026-12-11 20:06 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** Workspace `CP-20261211-001` through `CP-20261211-010` (split into per-repo `checkpoint.md`)
- **Work Summary:**
  - **UI Alignment, Responsiveness & Button Standardization:** Standardized spacing, alignment, 3-button & gesture Android nav insets, min/max dynamic font sizes (verified across Android, iPhone 12 mini XS/AX5, iPhone SE XS/AX5), and button consistency across `logistics-app`.
  - **Restored Ryno Orange (`#FF5A1F`) + Kraft Sand (`#F9F8F5`) + Peach (`#FFF3E6`) Brand System:** Updated global tokens, primary CTAs, active tab bar, wallet credits card, referral/account cards, auth footer, payment screen, cancel sheet, and `'Ryno for Business'` WebView title.
  - **Unified All Drop Markers, Connectors, Mid-Stop Badges & Timeline Dots to Ryno Orange (`#FF5A1F` / `brand`):** Updated `map-pin.tsx` (`DROP_PIN_COLOR`), route connectors (`home-header-banner.tsx`, `review-booking-cards.tsx`, `stops-sheet.tsx`, `address-search-card.tsx`), stop badges/via pins (`stop-badge.tsx`, `order-route.tsx`, `stop-progress-list.tsx`, `tracking-map.tsx`), and Orders timeline dots (`order-history-row.tsx`, `order-status-timeline.tsx`).
  - **Drop Contact & Map Pin Fixes:** Updated pin callout to `"Your goods will be dropped here"` in orange, enabled tap-to-move-pin (`onMapClick`), restored the round collapse/expand chevron in the sheet header, added optional `House / Apartment / Shop`, Saved/Recent Contacts picker (`saved-contacts-sheet.tsx`), orange `"Use my mobile number"` checkbox, `"Confirm and Proceed"` CTA, and removed asymmetric `pinOffset`/`framePath` framing so the selection pin + callout stay dead-center horizontally and vertically above the sheet (`use-map-pin-framing.ts`, `use-map-camera.ts`, `select-location-map-screen.tsx`).
  - **Vehicle Selection & Review Booking Fixes:** Fixed `RideOptionRow` text truncation and removed `km` displays; mapped all 11 vehicle images; replaced the broken `scrollTo` collapse hack in `trip-confirmation-screen.tsx` with a smooth `sheetPosition`-driven cross-fade that shows only the selected vehicle card cleanly in front when collapsed while preserving exact original card order when open; added Review Booking coupon breakdown (`₹original - ₹discount`), 11-vehicle loading/unloading banner, GSTIN card + 15-char validation modal (`gstin-sheet.tsx`, `gstin-storage.ts`) + Profile GSTIN field, and Payment Methods UPI 5-app strip (`upi-app-strip.tsx`).
  - **Dec 10 Live Bug Fixes:** Fixed first-open Offers `Apply` freeze (`offers-screen.tsx`), Rebook `QUOTE_ALREADY_USED` + multi-stop rebook + false 60s lock, delayed driver-search message & cancel CTA, Android 3-button nav overlaps, auto-open `RateTripSheet` on completion, login 18+ pointer, GPS-off prompt, and `android:configChanges` (`fontScale|density|layoutDirection` via `plugins/with-android-config-changes.js` + `app.config.ts`).
  - **Comparison Evidence:** Generated live BEFORE/AFTER screenshots and 11-page PDF (`qa-screens/whatsapp-changes/user-app-before-after-comparison.pdf`).
- **Files Touched / Created:**
  - `checkpoint.md` — Created dedicated repo-local append-only checkpoint log.
  - `AGENTS.md`, `.agents/rules/checkpoint-log.md` — Scoped mandatory checkpoint logging to `./checkpoint.md`.
  - See `git status` on `refactor_codebase` for full set of UI, map, trip, orders, wallet, payment, and Android manifest files from this session.
- **API / Schema / Contract Impact:** None (JS changes are OTA-safe; `AndroidManifest.xml` + `plugins/with-android-config-changes.js` + `app.config.ts` are **Native-runtime-affecting** and take effect on next Android binary build).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
  - Live Android Emulator (`emulator-5554`, 3-button nav) verified across Drop Contact (centered pin + chevron), Vehicle Selection (open → collapsed selected peek → reopened exact order), Review Booking (+ coupon apply + GSTIN modal), Home, Orders, Account, Wallet, and Payment Methods.
- **Open Blockers / Handoff Notes:**
  - Adding `expo-contacts` for OS phonebook access requires explicit user approval per `AGENTS.md`.
  - Pending cross-repo features tracked in workspace `../TODO.md`: English/Hindi i18n, Easebuzz online checkout & wallet payment/top-up wiring, backend GSTIN sync, Consignment Note PDF download, and loading vs unloading free waiting split once product rules are confirmed.

---

## CP-20261211-002 — Auto-Scroll Trimmed Selected Vehicle Into View & Silky Two-Stage Sheet Transitions (`logistics-app`)

- **Timestamp:** 2026-12-11 20:14 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-001`
- **Work Summary:**
  - Root cause of bottom card trimming: `AppBottomSheet` sizes its inner flex container to `maxDetentHeight` and translates down at resting detents, so `paddingBottom: footerHeight + 16` left zero scrollable room at `restCap` to bring the last card's bottom border above the fixed footer.
  - Extracted dedicated `useVehicleSheet` hook (`src/features/trip/hooks/use-vehicle-sheet.ts`) with exact detent-aware `scrollPaddingBottom` (`Math.max(0, maxDetentHeight - activeSheetHeight) + footerHeight + 16`) and automatic minimal smooth scroll (`scrollTo({ animated: true })`) whenever any selected card is clipped at either the bottom footer edge or top header edge — bringing the entire card + border + breathing margin cleanly into view without reordering cards.
  - Upgraded collapse/expand transitions: eliminated competing `withTiming` vs native `onPositionChange` updates during user drags, and replaced linear overlap with a two-stage non-ghosting cross-fade + subtle scale/glide (`listAnimatedStyle` & `peekCardAnimatedStyle`) between the ordered list and the single selected vehicle peek card.
- **Files Touched / Created:**
  - `src/features/trip/hooks/use-vehicle-sheet.ts` — New hook managing detents, detent-aware `scrollPaddingBottom`, automatic trimmed-card scroll-into-view, and silky two-stage collapse/expand transitions.
  - `src/features/trip/screens/trip-confirmation-screen.tsx` — Wired `useVehicleSheet` and `scrollRef` / `onScroll` / `registerRowLayout` cleanly (reduced screen to ~270 LOC).
  - `qa-screens/whatsapp-changes/{after/02-vehicle-selection.png,side-by-side/compare-02-vehicle-selection.png,user-app-before-after-comparison.pdf}` — Rebuilt with verified untrimmed Vehicle Selection screenshot.
  - `checkpoint.md` — Appended `CP-20261211-002`.
- **API / Schema / Contract Impact:** None (JS-only UI & animation improvement; OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
  - Live device verification on Android Emulator (`emulator-5554`, 3-button nav): verified tapping bottom card (`Pickup 8ft`) auto-scrolls smoothly so full orange border & bottom margin are untrimmed above footer, collapsing smoothly shows only `Pickup 8ft` in front, and tapping to reopen restores the exact list order with `Pickup 8ft` remaining untrimmed.
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-003 — Removed Temporary QA Comparison Images, PDF & BEFORE/AFTER Report From `logistics-app`

- **Timestamp:** 2026-12-11 20:16 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-002`
- **Work Summary:**
  - Deleted `qa-screens/` (`qa-screens/whatsapp-changes/{before,after,side-by-side}`, `user-app-before-after-comparison.pdf`, and `BEFORE_AFTER_REPORT.md`) from `logistics-app` per user request to keep the repo clean.
- **Files Touched / Created:**
  - `qa-screens/` — Removed directory (comparison PNGs, PDF, and BEFORE/AFTER markdown report).
  - `checkpoint.md` — Appended `CP-20261211-003`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** Confirmed via `git status` that `qa-screens/` is completely gone and `npx prettier --check checkpoint.md` passes.
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-002 — Auto-Scroll Trimmed Selected Vehicle Into View & Silky Two-Stage Sheet Transitions (`logistics-app`)

- **Timestamp:** 2026-12-11 20:14 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-001`
- **Work Summary:**
  - Root cause of bottom card trimming: `AppBottomSheet` sizes its inner flex container to `maxDetentHeight` and translates down at resting detents, so `paddingBottom: footerHeight + 16` left zero scrollable room at `restCap` to bring the last card's bottom border above the fixed footer.
  - Extracted dedicated `useVehicleSheet` hook (`src/features/trip/hooks/use-vehicle-sheet.ts`) with exact detent-aware `scrollPaddingBottom` (`Math.max(0, maxDetentHeight - activeSheetHeight) + footerHeight + 16`) and automatic minimal smooth scroll (`scrollTo({ animated: true })`) whenever any selected card is clipped at either the bottom footer edge or top header edge — bringing the entire card + border + breathing margin cleanly into view without reordering cards.
  - Upgraded collapse/expand transitions: eliminated competing `withTiming` vs native `onPositionChange` updates during user drags, and replaced linear overlap with a two-stage non-ghosting cross-fade + subtle scale/glide (`listAnimatedStyle` & `peekCardAnimatedStyle`) between the ordered list and the single selected vehicle peek card.
- **Files Touched / Created:**
  - `src/features/trip/hooks/use-vehicle-sheet.ts` — New hook managing detents, detent-aware `scrollPaddingBottom`, automatic trimmed-card scroll-into-view, and silky two-stage collapse/expand transitions.
  - `src/features/trip/screens/trip-confirmation-screen.tsx` — Wired `useVehicleSheet` and `scrollRef` / `onScroll` / `registerRowLayout` cleanly (reduced screen to ~270 LOC).
  - `qa-screens/whatsapp-changes/{after/02-vehicle-selection.png,side-by-side/compare-02-vehicle-selection.png,user-app-before-after-comparison.pdf}` — Rebuilt with verified untrimmed Vehicle Selection screenshot.
  - `checkpoint.md` — Appended `CP-20261211-002`.
- **API / Schema / Contract Impact:** None (JS-only UI & animation improvement; OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
  - Live device verification on Android Emulator (`emulator-5554`, 3-button nav): verified tapping bottom card (`Pickup 8ft`) auto-scrolls smoothly so full orange border & bottom margin are untrimmed above footer, collapsing smoothly shows only `Pickup 8ft` in front, and tapping to reopen restores the exact list order with `Pickup 8ft` remaining untrimmed.
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-003 — Removed Temporary QA Comparison Images, PDF & BEFORE/AFTER Report From `logistics-app`

- **Timestamp:** 2026-12-11 20:16 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-002`
- **Work Summary:**
  - Deleted `qa-screens/` (`qa-screens/whatsapp-changes/{before,after,side-by-side}`, `user-app-before-after-comparison.pdf`, and `BEFORE_AFTER_REPORT.md`) from `logistics-app` per user request to keep the repo clean.
- **Files Touched / Created:**
  - `qa-screens/` — Removed directory (comparison PNGs, PDF, and BEFORE/AFTER markdown report).
  - `checkpoint.md` — Appended `CP-20261211-003`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** Confirmed via `git status` that `qa-screens/` is completely gone and `npx prettier --check checkpoint.md` passes.
- **Open Blockers / Handoff Notes:** None.

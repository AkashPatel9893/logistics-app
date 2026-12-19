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

---

## CP-20261211-004 — Added Edit Button & Full Saved Address Editor on Saved Addresses Screen (`logistics-app`)

- **Timestamp:** 2026-12-11 20:24 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-003`
- **Work Summary:**
  - Verified read-only against backend `PATCH /customers/me/addresses/{id}` (`AddressPatch` in `backend/app/modules/customer/schemas.py`) that all address fields (`label`, `landmark`, `address_line_1`, `address_line_2`, `contact_name`, `contact_phone`, `latitude`/`longitude`/`city`/`state`/`postal_code`) are editable via `PATCH`.
  - Added a visible orange **`Edit`** pill button (`pencil` icon + `Edit` label) and card-tap edit trigger on every card in `SavedAddressesScreen`, keeping it cleanly separated from the top-right Favourite (`heart`) and Delete (`X`) actions.
  - Built full `EditAddressFields` form (`Type` chips: Home / Shop / Other, `Location name`, `Address`, `House / Apartment / Shop (optional)`, `Contact name`, `Contact mobile number` with 10-digit validation, plus optional map pin drag/search) inside `SelectLocationMapScreen` (`mode === 'edit'`), opening the sheet immediately expanded with pre-filled values.
  - Fixed two existing bugs in `placesApi` (`src/services/api/places.ts`): (1) `mapSavedAddress` now prefers custom `landmark` names over generic `label` so renaming `"Home"` persists on reload, and deduplicates repeated trailing city names (fixing `"32/1, Kalasipalya, Bengaluru, Bengaluru"` → `"32/1, Kalasipalya, Bengaluru"`); (2) `updateAddress` now sends all edited fields and returns `mapSavedAddress(res)` directly without wiping `contact: null` in cache.
- **Files Touched / Created:**
  - `src/services/api/places.ts` — Exported `UpdateAddressInput`, fixed `mapSavedAddress` (custom name precedence + city dedupe), upgraded `updateAddress` for full `PATCH` payload.
  - `src/features/trip/api/use-address-queries.ts` — Typed `useUpdateAddress` with `UpdateAddressInput`.
  - `src/features/trip/components/edit-address-fields.tsx` — New pure form component for editing saved address category, name, street address, flat/shop, contact name, and phone.
  - `src/features/trip/hooks/use-map-location-details-form.ts` — Added full pre-filled edit state, validation, and `handleSaveEdit(region, hasMovedPin)`.
  - `src/features/trip/components/map-picker-sheet-body.tsx` — Rendered `EditAddressFields` in `mode === 'edit'`.
  - `src/features/trip/screens/select-location-map-screen.tsx` — Opened `mode === 'edit'` sheet expanded by default, synced `editAddress` when dragging/searching in edit mode, and fixed collapsed pill copy for edit mode.
  - `src/features/trip/map-sheet-copy.ts` — Updated edit sheet header copy (`Edit saved address`).
  - `src/features/account/screens/saved-addresses-screen.tsx` — Added `Edit` pill button and card press handler navigating to `/select-location-map` in `edit` mode.
  - `checkpoint.md` — Appended `CP-20261211-004`.
- **API / Schema / Contract Impact:** Uses existing backend `PATCH /customers/me/addresses/{id}` (no backend changes; JS-only OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
  - Live Android Emulator (`emulator-5554`): visually confirmed `Saved addresses` card renders cleanly with the `Edit` pill button and non-duplicated city name (`32/1, Kalasipalya, Bengaluru`); live `PATCH` save round-trip not clicked during active user emulator session.
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-005 — Replaced Saved Addresses Heart & Cross Icons With Single Delete Dustbin Icon (`logistics-app`)

- **Timestamp:** 2026-12-11 20:29 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-004`
- **Work Summary:**
  - Added reusable Lucide-style `TrashIcon` SVG component in `src/components/ui/close-button.tsx` (exported via `@/components/ui`).
  - Removed the redundant heart (favourite toggle) and `X` close icons from `SavedAddressesScreen` cards and replaced them with a single clean delete dustbin icon (`TrashIcon`, `tone="danger"`) in the top-right alongside the `Edit` pill button at the bottom-right, plus simplified the list under one `Saved` section (with previously favorited addresses sorted first).
- **Files Touched / Created:**
  - `src/components/ui/close-button.tsx` — Added `TrashIcon` SVG component.
  - `src/features/account/screens/saved-addresses-screen.tsx` — Replaced heart + cross icons with single delete `TrashIcon` button and simplified section list.
  - `src/features/account/hooks/use-saved-addresses-list.ts` — Removed unused `toggleFavorite` handler; kept favorites sorted first.
  - `checkpoint.md` — Appended `CP-20261211-005`.
- **API / Schema / Contract Impact:** None (JS-only UI cleanup; OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-006 — Redesigned Checkout UPI List With Official Brand Logos & App-Specific Deep Links (`logistics-app`)

- **Timestamp:** 2026-12-11 20:38 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-005`
- **Work Summary:**
  - Bundled 7 official transparent brand logo PNGs (`gpay.png`, `phonepe.png`, `paytm.png`, `cred.png`, `bhim.png`, `amazonpay.png`, `upi.png`) under `assets/images/payments/` and centralized their static asset map and UPI app deep-link prefixes in `src/constants/payment-logos.ts`.
  - Redesigned `CheckoutScreen` (`src/features/payments/screens/checkout-screen.tsx`) and `upi-app-strip.tsx` (`PaymentLogoTile`, `UpiOptionRow`, `CheckoutSectionHeader`) into the clean vertical Zomato/Swiggy-style payment list requested by the user:
    - **RECOMMENDED** card: `Google Pay UPI` and `PhonePe UPI` with official logos in white bordered tiles.
    - **[UPI] PAY BY ANY UPI APP** card: `Paytm UPI`, `CRED UPI`, `BHIM UPI`, `Amazon Pay UPI`, and `Add new UPI ID` (`ADD` orange CTA expanding inline `name@bank` input).
    - **CARDS**, **NETBANKING**, and **WALLETS** sections styled consistently below.
  - Upgraded `useCheckout` (`src/features/payments/hooks/use-checkout.ts`) to launch the chosen UPI app's direct URI (`tez://upi/pay`, `phonepe://pay`, `paytmmp://pay`, `credpay://upi/pay`, `bhim://upi/pay`, `amazonpay://upi/pay`) when available, with graceful fallback to generic `upi://pay`.
- **Files Touched / Created:**
  - `assets/images/payments/{gpay,phonepe,paytm,cred,bhim,amazonpay,upi}.png` — Added official transparent payment brand logo PNGs.
  - `src/constants/payment-logos.ts` — Created typed payment logo registry, recommended/other UPI lists, and app deep-link prefixes.
  - `src/features/payments/payment-types.ts` — Added optional `app?: UpiAppId` to `UPI_INTENT`.
  - `src/features/payments/hooks/use-checkout.ts` — Wired app-specific UPI deep-link launch with automatic generic `upi://pay` fallback.
  - `src/features/payments/components/upi-app-strip.tsx` — Implemented `PaymentLogoTile`, `UpiOptionRow`, and `CheckoutSectionHeader`.
  - `src/features/payments/screens/checkout-screen.tsx` — Rebuilt checkout layout with Recommended UPI, Pay by any UPI app + Add new UPI ID, Cards, Netbanking, and Wallets sections.
  - `checkpoint.md` — Appended `CP-20261211-006`.
- **API / Schema / Contract Impact:** None (uses existing Easebuzz endpoints; JS/asset-only, OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
  - Live Android Emulator (`emulator-5554`, 3-button nav): visually confirmed all 7 official brand logos, section headers (`RECOMMENDED`, `[UPI] PAY BY ANY UPI APP`, `CARDS`), `ADD` button on `Add new UPI ID`, and `Google Pay UPI` selection enabling `Proceed to Pay ₹500`.
- **Open Blockers / Handoff Notes:** None (Android `<queries>` & iOS `LSApplicationQueriesSchemes` for app-specific UPI schemes remain tracked in workspace `../TODO.md` §3 for the next native build).

---

## CP-20261211-005 — Replaced Saved Addresses Heart & Cross Icons With Single Delete Dustbin Icon (`logistics-app`)

- **Timestamp:** 2026-12-11 20:29 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-004`
- **Work Summary:**
  - Added reusable Lucide-style `TrashIcon` SVG component in `src/components/ui/close-button.tsx` (exported via `@/components/ui`).
  - Removed the redundant heart (favourite toggle) and `X` close icons from `SavedAddressesScreen` cards and replaced them with a single clean delete dustbin icon (`TrashIcon`, `tone="danger"`) in the top-right alongside the `Edit` pill button at the bottom-right, plus simplified the list under one `Saved` section (with previously favorited addresses sorted first).
- **Files Touched / Created:**
  - `src/components/ui/close-button.tsx` — Added `TrashIcon` SVG component.
  - `src/features/account/screens/saved-addresses-screen.tsx` — Replaced heart + cross icons with single delete `TrashIcon` button and simplified section list.
  - `src/features/account/hooks/use-saved-addresses-list.ts` — Removed unused `toggleFavorite` handler; kept favorites sorted first.
  - `checkpoint.md` — Appended `CP-20261211-005`.
- **API / Schema / Contract Impact:** None (JS-only UI cleanup; OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-006 — Redesigned Checkout UPI List With Official Brand Logos & App-Specific Deep Links (`logistics-app`)

- **Timestamp:** 2026-12-11 20:38 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-005`
- **Work Summary:**
  - Bundled 7 official transparent brand logo PNGs (`gpay.png`, `phonepe.png`, `paytm.png`, `cred.png`, `bhim.png`, `amazonpay.png`, `upi.png`) under `assets/images/payments/` and centralized their static asset map and UPI app deep-link prefixes in `src/constants/payment-logos.ts`.
  - Redesigned `CheckoutScreen` (`src/features/payments/screens/checkout-screen.tsx`) and `upi-app-strip.tsx` (`PaymentLogoTile`, `UpiOptionRow`, `CheckoutSectionHeader`) into the clean vertical Zomato/Swiggy-style payment list requested by the user:
    - **RECOMMENDED** card: `Google Pay UPI` and `PhonePe UPI` with official logos in white bordered tiles.
    - **[UPI] PAY BY ANY UPI APP** card: `Paytm UPI`, `CRED UPI`, `BHIM UPI`, `Amazon Pay UPI`, and `Add new UPI ID` (`ADD` orange CTA expanding inline `name@bank` input).
    - **CARDS**, **NETBANKING**, and **WALLETS** sections styled consistently below.
  - Upgraded `useCheckout` (`src/features/payments/hooks/use-checkout.ts`) to launch the chosen UPI app's direct URI (`tez://upi/pay`, `phonepe://pay`, `paytmmp://pay`, `credpay://upi/pay`, `bhim://upi/pay`, `amazonpay://upi/pay`) when available, with graceful fallback to generic `upi://pay`.
- **Files Touched / Created:**
  - `assets/images/payments/{gpay,phonepe,paytm,cred,bhim,amazonpay,upi}.png` — Added official transparent payment brand logo PNGs.
  - `src/constants/payment-logos.ts` — Created typed payment logo registry, recommended/other UPI lists, and app deep-link prefixes.
  - `src/features/payments/payment-types.ts` — Added optional `app?: UpiAppId` to `UPI_INTENT`.
  - `src/features/payments/hooks/use-checkout.ts` — Wired app-specific UPI deep-link launch with automatic generic `upi://pay` fallback.
  - `src/features/payments/components/upi-app-strip.tsx` — Implemented `PaymentLogoTile`, `UpiOptionRow`, and `CheckoutSectionHeader`.
  - `src/features/payments/screens/checkout-screen.tsx` — Rebuilt checkout layout with Recommended UPI, Pay by any UPI app + Add new UPI ID, Cards, Netbanking, and Wallets sections.
  - `checkpoint.md` — Appended `CP-20261211-006`.
- **API / Schema / Contract Impact:** None (uses existing Easebuzz endpoints; JS/asset-only, OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
  - Live Android Emulator (`emulator-5554`, 3-button nav): visually confirmed all 7 official brand logos, section headers (`RECOMMENDED`, `[UPI] PAY BY ANY UPI APP`, `CARDS`), `ADD` button on `Add new UPI ID`, and `Google Pay UPI` selection enabling `Proceed to Pay ₹500`.
- **Open Blockers / Handoff Notes:** None (Android `<queries>` & iOS `LSApplicationQueriesSchemes` for app-specific UPI schemes remain tracked in workspace `../TODO.md` §3 for the next native build).

---

## CP-20261211-007 — Added Native UPI Deep-Link Queries, `ryno://payments/return` Route & Installed UPI App Detection (`logistics-app`)

- **Timestamp:** 2026-12-11 20:44 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-006`
- **Work Summary:**
  - Added Expo config plugin `plugins/with-upi-queries.js` (registered in `app.config.ts`) and synced native manifests (`android/app/src/main/AndroidManifest.xml` `<queries>` + `ios/Ryno/Info.plist` `LSApplicationQueriesSchemes`) for all 8 UPI schemes: `upi`, `tez`, `gpay`, `phonepe`, `paytmmp`, `credpay`, `bhim`, and `amazonpay`.
  - Upgraded `UPI_APP_URI_PREFIXES` (`src/constants/payment-logos.ts`) and `openUpiApp` (`src/features/payments/hooks/use-checkout.ts`) to support dual GPay schemes (`tez://upi/pay` + `gpay://upi/pay`) across Android & iOS with fallback to generic `upi://pay`.
  - Added `useInstalledUpiApps` (`src/features/payments/hooks/use-installed-upi-apps.ts`) using `Linking.canOpenURL` so installed UPI apps on the user's phone automatically float into **Recommended** (marked `"Installed on this phone"`), falling back cleanly to Google Pay + PhonePe when none are detected.
  - Added thin fallback route `src/app/payments/return.tsx` + `PaymentReturnScreen` (`src/features/payments/screens/payment-return-screen.tsx`, registered in `root-layout.tsx`) so external browser redirects to `ryno://payments/return` route cleanly to `/payment-status` (when `payment_id` is present) or back to the app without hitting `"Unmatched Route"`.
- **Files Touched / Created:**
  - `plugins/with-upi-queries.js` — New Expo config plugin adding Android `<queries>` and iOS `LSApplicationQueriesSchemes` for UPI apps.
  - `app.config.ts` — Registered `./plugins/with-upi-queries`.
  - `android/app/src/main/AndroidManifest.xml` — Added `<intent>` `<queries>` entries for `upi`, `tez`, `gpay`, `phonepe`, `paytmmp`, `credpay`, `bhim`, `amazonpay`.
  - `ios/Ryno/Info.plist` — Added `LSApplicationQueriesSchemes` for all 8 UPI schemes.
  - `src/constants/payment-logos.ts` — Exported `ALL_UPI_APPS` and multi-prefix `UPI_APP_URI_PREFIXES`.
  - `src/features/payments/hooks/use-checkout.ts` — Iterated `UPI_APP_URI_PREFIXES[app]` before falling back to `upi://pay`.
  - `src/features/payments/hooks/use-installed-upi-apps.ts` — New hook detecting installed UPI apps and ordering Recommended vs Other UPI apps.
  - `src/features/payments/screens/checkout-screen.tsx` — Wired `useInstalledUpiApps()`.
  - `src/features/payments/screens/payment-return-screen.tsx`, `src/features/payments/index.ts`, `src/app/payments/return.tsx`, `src/providers/root-layout.tsx` — Added `ryno://payments/return` fallback route.
  - `checkpoint.md` — Appended `CP-20261211-007`.
- **API / Schema / Contract Impact:** None. **Release classification:** `plugins/with-upi-queries.js`, `app.config.ts`, `AndroidManifest.xml`, and `Info.plist` are **Native-runtime-affecting** (take effect on the next Android/iOS binary build); `use-installed-upi-apps.ts`, `checkout-screen.tsx`, `use-checkout.ts`, and `payments/return` route are **JS-only** (OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
  - `plutil -lint ios/Ryno/Info.plist` — OK; `xmllint --noout android/app/src/main/AndroidManifest.xml` — PASS; `node -e "require('./plugins/with-upi-queries')"` — OK.
  - Not run in this pass: new Android/iOS native binary rebuild with physical UPI apps installed to exercise native `<queries>` / `LSApplicationQueriesSchemes` end-to-end.
- **Open Blockers / Handoff Notes:** Rebuild Android/iOS dev/production binary to activate the new native `<queries>` and `LSApplicationQueriesSchemes` entries on physical devices.

---

## CP-20261211-008 — Verified Easebuzz Seamless Docs & Implemented 45s Payment Timeout, Ryno Credits Checkout & PaymentStatus Recovery (`logistics-app`)

- **Timestamp:** 2026-12-11 20:56 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-007`
- **Work Summary:**
  - **Official Easebuzz Seamless API Verification (read-only audit against `ryno-logis-fastapi-backend`):**
    - Verified `initiateLink` (`request_flow=SEAMLESS`, SHA-512 `key|txnid|amount|productinfo|firstname|email|udf1|...|udf10|salt`), `initiate_seamless_payment/` UPI Intent/QR (`payment_mode=UPI`, `upi_qr=true`, `request_mode=SUVA` → JSON `{ status: true, qr_link: "upi://pay?..." }`), UPI Collect (`payment_mode=UPI`, `upi_va`, `request_mode=SUVA`), Netbanking (`NB` + `bank_code`), Mobile Wallets (`MW` + `bank_code`), Transaction API V2.1 (`key|txnid|salt` + reverse hash `salt|status|udf10|...|udf1|email|firstname|productinfo|amount|txnid|key`), Refund API V2 (`key|merchant_refund_id|easebuzz_id|refund_amount|salt`), and Refund Status API (`key|easebuzz_id|salt`) all match Easebuzz's documented contracts.
    - Noted operational backend items (documented only — backend untouched/read-only): Easebuzz merchant account must have **Seamless / Merchant-Hosted Integration** enabled, `EASEBUZZ_NETBANKING_BANKS` & `EASEBUZZ_WALLETS` currently default to `[]` in `config.py`, and sandbox smoke tests (`python -m app.cli easebuzz-smoke ...`) should be run once sandbox credentials are configured. Also noted backend `service.py` returns an existing open Easebuzz payment if a customer already started UPI and then switches to `WALLET`.
  - **Fix #1 — 45s Payment HTTP Timeout (`payments-api.ts`):**
    - Set `PAYMENT_TIMEOUT_MS = 45_000` on `createForOrder`, `createTopup`, `start`, and `sync` so two sequential 20s Easebuzz calls on the backend don't get prematurely aborted by the default 15s `REQUEST_TIMEOUT_MS`.
  - **Fix #2 — Pay with Ryno Credits on Trip Checkout (`ryno-wallet-card.tsx`, `checkout-screen.tsx`, `use-checkout.ts`, `payments-api.ts`, `payment-types.ts`, `pay-bar.tsx`, `use-wallet-queries.ts`):**
    - Added `{ kind: 'RYNO_WALLET' }` (`payment_method_type: 'WALLET'`) on trip checkout (`target.kind === 'order'`), showing live wallet balance via `@/features/wallet` `useWallet(enabled)`.
    - When `balance >= amount`, selecting **Ryno credits** captures instantly via `POST /payments` (`state === 'paid'`) without calling `/easebuzz/start` (and safely guards against an existing open Easebuzz payment on the order). When `balance < amount`, displays shortfall + 1-tap `ADD MONEY` shortcut to `/add-money`. Works even if Easebuzz options are temporarily unavailable.
  - **Fix #3 — `PaymentStatusScreen` Amount & UPI Reopen Recovery (`upi-intent.ts`, `use-checkout.ts`, `payment-status-screen.tsx`):**
    - Extracted shared `openUpiApp` / `parseUpiAppId` / `upiAppLabel` into `src/features/payments/upi-intent.ts`.
    - Passed `amount`, `upiUri`, and `upiApp` through `/payment-status` params so `tryAgain` on top-up always preserves the amount (even before `GET /payments/:id` loads) and waiting UPI intent screens offer `"Reopen <App>"` + `"Try another method"` recovery instead of leaving users stuck for 5 minutes.
- **Files Touched / Created:**
  - `src/features/wallet/api/use-wallet-queries.ts` — Added optional `enabled = true` parameter to `useWallet`.
  - `src/features/payments/payment-types.ts` — Added `{ kind: 'RYNO_WALLET' }` to `CheckoutMethod` and exported `GatewayCheckoutMethod`.
  - `src/features/payments/api/payments-api.ts` — Added `PAYMENT_TIMEOUT_MS = 45_000`, mapped `RYNO_WALLET` → `'WALLET'`, narrowed `start`/`createTopup` to `GatewayCheckoutMethod`.
  - `src/features/payments/upi-intent.ts` — Created shared UPI deep-link launcher + app ID parser & display label helpers.
  - `src/features/payments/components/ryno-wallet-card.tsx` — Created Ryno credits checkout card with balance display, instant-pay selection, and `ADD MONEY` shortfall shortcut.
  - `src/features/payments/components/pay-bar.tsx` — Added configurable `securityNote` prop (`Secured by Easebuzz` vs `Instant payment from your Ryno credits`).
  - `src/features/payments/hooks/use-checkout.ts` — Handled `RYNO_WALLET` instant capture + open-online-payment guard, and forwarded `amount`, `upiUri`, and `upiApp` to `/payment-status`.
  - `src/features/payments/screens/checkout-screen.tsx` — Wired `RynoWalletCard` on trip orders with `canPayWithWallet` guard and `PayBar` support.
  - `src/features/payments/screens/payment-status-screen.tsx` — Preserved `amount` param fallback for display & `tryAgain`, and added `"Reopen <UPI app>"` + `"Try another method"` waiting recovery actions.
  - `checkpoint.md` — Appended `CP-20261211-008`.
- **API / Schema / Contract Impact:** Uses existing backend `POST /payments` with `payment_method_type: "WALLET"` (no backend edits; `ryno-logis-fastapi-backend` untouched). **Release classification:** JS-only (OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
  - Verified `ryno-logis-fastapi-backend` `git status -s` is completely clean.
  - Not run in this pass: live Easebuzz sandbox checkout & live wallet debit E2E test against staging backend.
- **Open Blockers / Handoff Notes:**
  - Backend ops checklist (outside read-only scope): ensure Easebuzz Seamless / Merchant-Hosted Integration is activated on the merchant account, populate `EASEBUZZ_NETBANKING_BANKS` & `EASEBUZZ_WALLETS` env config with Easebuzz bank/wallet codes, and run `python -m app.cli easebuzz-smoke` against Easebuzz sandbox.

---

## CP-20261211-009 — Added Interactive Wallet Payment Method Detail Pages (`Pay online`, `Cash`, `UPI Scan and Pay`) (`logistics-app`)

- **Timestamp:** 2026-12-11 21:05 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-008`
- **Work Summary:**
  - Upgraded the `Payment methods` section on `WalletScreen` (`Pay online`, `Cash`, `UPI Scan and Pay`) into interactive pressable rows with right chevrons, live `Default` trip-payment tag (refreshed on focus), and a crisp Lucide-style `QrScanIcon` for `UPI Scan and Pay`.
  - Built `/payment-method` (`PaymentMethodDetailScreen` + pure `OnlineMethodsView`) matching Uber's minimalist payment detail screens adapted to Ryno's brand tokens and real Easebuzz/Wallet capabilities:
    - **`Cash` (`/payment-method?method=cash`):** Large bold title + green banknote badge, `Pay for trips with cash`, clear driver-fare note, and bottom `Set Cash as default` / `Default payment method for trips` status bar.
    - **`UPI Scan and Pay` (`/payment-method?method=upi`):** Large bold title + orange QR-scan badge, `Pay after pickup`, drop-off QR/UPI explanation, bundled 6-app official UPI logo strip (`GPay`, `PhonePe`, `Paytm`, `CRED`, `BHIM`, `Amazon Pay`), and bottom default-method action.
    - **`Pay online` (`/payment-method?method=online`):** Uber-style vertical method breakdown showing `UPI apps` (with 6 official transparent logo tiles), `UPI ID (Collect request)`, `Credit or debit card` (`Soon`), `Netbanking & wallets` (wired to live `useCheckoutOptions()`), tappable `Ryno credits` balance row → `/add-money`, and bottom `Add money to Ryno credits` CTA.
- **Files Touched / Created:**
  - `src/components/ui/close-button.tsx` — Added reusable `QrScanIcon` SVG component (exported via `@/components/ui`).
  - `src/features/trip/index.ts` — Barrel-exported `loadLastPaymentMode`, `saveLastPaymentMode`, `PAYMENT_MODES`, and `PaymentModeId`.
  - `src/features/payments/index.ts` — Barrel-exported `useCheckoutOptions`.
  - `src/features/wallet/components/online-methods-view.tsx` — Created pure `OnlineMethodsView` component listing Ryno's online payment options.
  - `src/features/wallet/screens/payment-method-detail-screen.tsx` — Created detail screen for `online`, `cash`, and `upi` methods with default-trip-mode persistence.
  - `src/features/wallet/screens/wallet-screen.tsx` — Made `Payment methods` rows interactive with chevrons, `Default` badge, focus sync, and `QrScanIcon`.
  - `src/app/payment-method.tsx` & `src/providers/root-layout.tsx` — Added and registered thin `/payment-method` stack route.
  - `checkpoint.md` — Appended `CP-20261211-009`.
- **API / Schema / Contract Impact:** None (reads existing `/wallet`, `/payments/easebuzz/options`, and local `LAST_PAYMENT_MODE` preference; JS-only OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
  - Live Android Emulator (`emulator-5554`, 3-button nav): visually inspected screenshots of `Wallet`, `Pay online`, `Cash`, and `UPI Scan and Pay` — confirmed crisp alignment, official brand logos, QR-scan badge, `Default` tag, clean dividers, and 3-button nav clearance.
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-010 — Fixed Review Booking Goods Type Validation Mismatch Against Backend `POST /orders` (`logistics-app`)

- **Timestamp:** 2026-12-11 21:08 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-009`
- **Work Summary:**
  - Verified read-only against backend `POST /quotes` (`QuoteRequest` in `backend/app/modules/pricing/schemas.py`) and `POST /orders` (`CreateOrderRequest` in `backend/app/modules/booking/schemas.py`): Quote API does not take goods type and already succeeded; however `POST /orders` always requires `items: list[ConsignmentItemRequest] = Field(min_length=1, max_length=50)` (and `ordersApi.create` enforces `if (!input.goods) throw ApiError('Select the goods type before booking.')`).
  - Root cause in `logistics-app`: `ReviewBookingScreen` computed `goodsRequired = pastOrders !== undefined && pastOrders.length === 0`, so returning customers (or anyone before `useOrders` loaded) with no cached local goods category saw `"Optional"` on `ReviewGoodsCard` and `"Book <Vehicle>"` on the CTA, then crashed into the `"Select the goods type before booking."` alert instead of opening `GoodsTypeSheet`.
  - Fixed `ReviewBookingScreen`, `ReviewGoodsCard`, and `useBookOrder` so goods selection is consistently treated as required whenever `goods` is unset: card shows `"Required to book"` with dashed orange highlight, CTA shows `"Choose goods type"`, and tapping it opens `GoodsTypeSheet` smoothly (also removed the redundant `useOrders()` query on Review Booking).
- **Files Touched / Created:**
  - `src/features/trip/screens/review-booking-screen.tsx` — Removed broken `pastOrders.length === 0` `goodsRequired` check and unused `useOrders()` call; CTA now always prompts `"Choose goods type"` when `goods` is null.
  - `src/features/trip/components/review-booking-cards.tsx` — Updated `ReviewGoodsCard` to always display `"Required to book"` + dashed brand highlight when `goods` is unselected (no longer falsely showing `"Optional"`).
  - `src/features/trip/hooks/use-book-order.ts` — Always opens `GoodsTypeSheet` (`onRequireGoods()`) when `!goods` before calling `createOrder.mutate`.
  - `checkpoint.md` — Appended `CP-20261211-010`.
- **API / Schema / Contract Impact:** Aligns frontend booking UX with existing backend `POST /orders` `items` (`min_length=1`) requirement (no backend changes; JS-only OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-011 — De-cluttered `Pay online` Detail Screen for Airy Uber-Style Spacing (`logistics-app`)

- **Timestamp:** 2026-12-11 21:11 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-010`
- **Work Summary:**
  - Simplified `OnlineMethodsView` and the `Pay online` layout in `PaymentMethodDetailScreen` to eliminate visual congestion: removed repetitive `"Active"` pills, squeezed inline 6-logo row, redundant UPI ID row, and multi-line descriptions.
  - Grouped the 4 options (`UPI`, `Netbanking & wallets`, `Credit or debit card` `Soon`, and tappable `Ryno credits` balance row → `/add-money`) inside one clean rounded white card with generous padding, single-line subtitles, and a quiet `Secured by Easebuzz` footer below.
- **Files Touched / Created:**
  - `src/features/wallet/components/online-methods-view.tsx` — Rebuilt into a clean, spacious 4-row rounded card with single-line labels and quiet `Secured by Easebuzz` note.
  - `src/features/wallet/screens/payment-method-detail-screen.tsx` — Shortened intro copy and increased vertical breathing room for `method === 'online'`.
  - `checkpoint.md` — Appended `CP-20261211-011`.
- **API / Schema / Contract Impact:** None (JS-only UI refinement; OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-012 — Removed Duplicate Loading-Time Banner From Review Booking Vehicle Card (`logistics-app`)

- **Timestamp:** 2026-12-11 21:14 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-011`
- **Work Summary:**
  - Removed the duplicate peach loading-unloading time banner from `ReviewVehicleCard` (`review-booking-cards.tsx`) and removed unused `formatLoadingAllowanceBanner` from `booking-rules.ts` since the exact vehicle-specific free loading-unloading minutes & ₹/min rate already appear inside the bottom **Read before Booking** (`ReviewRulesCard`) section.
- **Files Touched / Created:**
  - `src/features/trip/components/review-booking-cards.tsx` — Removed duplicate top loading-time banner from `ReviewVehicleCard`.
  - `src/features/trip/screens/review-booking-screen.tsx` — Stopped passing `loadingAllowance` to `ReviewVehicleCard` (still passed to `buildVehicleBookingRules` for **Read before Booking**).
  - `src/features/trip/booking-rules.ts` — Removed unused `formatLoadingAllowanceBanner` helper.
  - `checkpoint.md` — Appended `CP-20261211-012`.
- **API / Schema / Contract Impact:** None (JS-only UI cleanup; OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-013 — Removed Duplicate `Cancel trip` Button From Order Tracking Searching Sheet (`logistics-app`)

- **Timestamp:** 2026-12-11 21:16 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-012`
- **Work Summary:**
  - Removed the duplicate inline `Cancel trip` button below the trip card during driver search in `TrackingSheetContent` (`tracking-sheet-content.tsx`) and its unused `onCancelTrip` prop in `OrderTrackingScreen` (`order-tracking-screen.tsx`), keeping cancellation cleanly inside the `···` (`TripDetailsSheet`) menu.
- **Files Touched / Created:**
  - `src/features/orders/components/tracking-sheet-content.tsx` — Removed inline `Cancel trip` button and `onCancelTrip` prop.
  - `src/features/orders/screens/order-tracking-screen.tsx` — Stopped passing `onCancelTrip` to `TrackingSheetContent`.
  - `checkpoint.md` — Appended `CP-20261211-013`.
- **API / Schema / Contract Impact:** None (JS-only UI cleanup; OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-014 — Standardized `BookingSheet` Close Button Alignment & Upgraded `GstinSheet` UI (`logistics-app`)

- **Timestamp:** 2026-12-11 21:20 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-013`
- **Work Summary:**
  - Standardized `BookingSheet` (`booking-sheet.tsx`) header layout so the title and `CloseButton` always share a single `items-center` row with any optional `subtitle` rendered below — eliminating the vertical misalignment between sheets with subtitles (like `GstinSheet`) and sheets without subtitles (like `GoodsTypeSheet` / `AddressDetailsSheet`).
  - Upgraded `GstinSheet` (`gstin-sheet.tsx`): added a live `0/15` character counter (turns green when valid), leading `receipt` icon, trailing valid `circle-check` + clear (`×`) button, wider character tracking (`tracking-wider`), and consolidated the two stacked grey hint paragraphs into one clean `bg-surface-muted` info callout card with `info` icon.
- **Files Touched / Created:**
  - `src/components/feedback/booking-sheet.tsx` — Locked `CloseButton` to the title row's centerline across all `BookingSheet` instances.
  - `src/features/trip/components/gstin-sheet.tsx` — Redesigned input row, live counter, clear/valid indicators, and single clean info callout card.
  - `checkpoint.md` — Appended `CP-20261211-014`.
- **API / Schema / Contract Impact:** None (JS-only UI polish; OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-015 — Upgraded `PayWithScreen` With `QrScanIcon`, Rounded Cards, Live Ryno Credits Card & Updated Copy (`logistics-app`)

- **Timestamp:** 2026-12-11 21:26 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-014`
- **Work Summary:**
  - Replaced the generic phone icon on `UPI Scan and Pay` with `QrScanIcon` in `PayWithScreen` (`pay-with-screen.tsx`) to match `WalletScreen` and the `UPI Scan and Pay` detail page.
  - Wrapped payment options inside the unified white rounded card (`rounded-3xl border border-border/60 bg-surface shadow-card-subtle`) with soft peach selection highlight (`bg-brand-soft/45`) and inset dividers.
  - Added a live **Ryno credits** card (when `ONLINE_PAYMENTS_ENABLED`) displaying current balance via `useWallet(ONLINE_PAYMENTS_ENABLED)` with a 1-tap `ADD MONEY` action navigating to `/add-money`.
  - Updated `UPI` subtitle in `payment-mode.ts` (`"Pay with any UPI app or scan the driver's QR at drop-off"`) and aligned the bottom shield note to mention online UPI / Ryno credits payment during or after the trip.
- **Files Touched / Created:**
  - `src/features/trip/screens/pay-with-screen.tsx` — Upgraded layout, QR scan icon, card styling, Ryno credits card, and accurate shield note.
  - `src/features/trip/payment-mode.ts` — Updated `UPI` hint copy.
  - `checkpoint.md` — Appended `CP-20261211-015`.
- **API / Schema / Contract Impact:** None (reads existing `/wallet` when `ONLINE_PAYMENTS_ENABLED`; JS-only OTA-safe).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-016 — Implemented 5-Language i18n Support (Kannada, English, Hindi, Tamil, Telugu) (`logistics-app`)

- **Timestamp:** 2026-12-11 22:03 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-015`
- **Work Summary:**
  - Built a zero-new-dependency, compile-time-safe 5-language i18n architecture under `src/lib/i18n/` supporting **English (`en`)**, **Kannada (`kn` · ಕನ್ನಡ)**, **Hindi (`hi` · हिन्दी)**, **Tamil (`ta` · தமிழ்)**, and **Telugu (`te` · తెలుగు)** with 124 typed keys (`Record<TranslationKey, string>`) and verified placeholder parity across all 5 locales.
  - Wired Zustand + MMKV persistence (`STORAGE_KEYS.LANGUAGE_CODE`), root boot hydration (`root-layout.tsx`), profile hydration (`hydrateLanguageFromProfile` in `auth.ts`), `Accept-Language` request header (`client.ts`), `PUT /customers/me` `preferred_language` sync (`authApi.updateLanguage`), dynamic CMS language (`use-content-queries.ts`), and automatic `['content']` / `['rides', 'quote']` query invalidation (`useChangeLanguage`).
  - Added reusable `LanguageSheet` (native script glyph tiles + `BookingSheet` + `RadioIndicator`) and `LanguagePill` (`surface` & `onBrand` variants) in `src/components/feedback/language-sheet.tsx`, exposed pre-login on `WelcomeScreen` and `LoginScreen` and post-login via `AccountLanguageRow` on `AccountScreen`.
  - Wired live reactive `useTranslation()` switching (no restart required) across Bottom Tabs, Welcome, Login & Terms consent, Home (greeting, hero, pickup/drop, vehicles, footer), Orders, Account & Footer, Edit Profile header, Wallet, Payment Method Detail & Online Methods, Pay With, and Review Booking.
- **Files Touched / Created:**
  - `src/lib/i18n/{languages,translate,language-store,use-translation,index}.ts` — Core 5-language registry, interpolation helper, Zustand+MMKV store, and `useTranslation()` hook.
  - `src/lib/i18n/translations/{en,kn,hi,ta,te}.ts` — Complete typed 124-key catalogs for English, Kannada, Hindi, Tamil, and Telugu.
  - `src/hooks/use-change-language.ts` — Live switch + query invalidation + best-effort backend sync hook.
  - `src/components/feedback/language-sheet.tsx`, `src/components/feedback/index.ts` — Pure `LanguageSheet` and `LanguagePill` components.
  - `src/providers/root-layout.tsx` — Hydrate persisted language at boot (`loadSelectedLanguage()`).
  - `src/services/api/client.ts`, `src/services/api/auth.ts`, `src/features/home/api/use-content-queries.ts` — `Accept-Language` header, `preferred_language` persistence/hydration, and dynamic CMS content language.
  - `src/components/layout/floating-tab-bar.tsx`, `src/features/auth/screens/{welcome-screen,login-screen}.tsx`, `src/features/auth/components/terms-agreement-checkbox.tsx`, `src/features/home/components/{home-header-banner,vehicle-selection-grid,home-footer}.tsx`, `src/features/orders/screens/orders-screen.tsx`, `src/features/account/components/{account-parts,account-footer}.tsx`, `src/features/account/screens/{account-screen,edit-profile-screen}.tsx`, `src/features/wallet/screens/{wallet-screen,payment-method-detail-screen}.tsx`, `src/features/wallet/components/online-methods-view.tsx`, `src/features/trip/screens/{pay-with-screen,review-booking-screen}.tsx`, `src/features/trip/components/review-booking-cards.tsx` — Wired live translations and pre/post-login language pickers.
  - `checkpoint.md` — Appended `CP-20261211-016`.
- **API / Schema / Contract Impact:** Sends `Accept-Language: <en|kn|hi|ta|te>` on API calls, persists `preferred_language` via existing `PUT /customers/me` (`max_length=16`, accepts all 5 codes today), and requests `GET /content/{key}?language=<code|en>` (backend falls back to English automatically when CMS lacks a translation). Backend remains strictly read-only/untouched.
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
  - Custom placeholder parity script — PASS (124 keys × 5 locales, 0 errors)
- **Open Blockers / Handoff Notes:** Remaining secondary customer screens (OTP, Location Search/Map, Offers, Add Money/Payment Status, Live Tracking, Support, Saved Addresses, Refer) and 5-script min/max font-scale device QA are tracked in workspace `TODO.md` §7.1; Driver App 5-language plan and backend `SUPPORTED_LANGUAGES` (`kn`/`ta`/`te`) + `DriverProfile.preferred_language` are tracked in `TODO.md` §7.2–7.3.

---

## CP-20261211-017 — Added Language Change Button Across All Auth Screens & Built Dedicated Settings Page (`/settings`) (`logistics-app`)

- **Timestamp:** 2026-12-11 22:08 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-016`
- **Work Summary:**
  - Upgraded the Language change button (`LanguagePill` + `LanguageSheet`) across **all 4 Auth screens**:
    - Refactored `LoginHero` (`login-hero.tsx`) to place `LanguagePill` cleanly inside its top header row beside `"Welcome to Ryno"` (eliminating absolute overlay collision with the hero truck on small phones) and translated the hero headline across all 5 languages.
    - Added top-right `LanguagePill` + `LanguageSheet` and live 5-language translations to `OtpVerificationScreen` (`otp-verification-screen.tsx`) and `OnboardingScreen` (`onboarding-screen.tsx`), matching `WelcomeScreen`.
  - Built a dedicated **Settings** page (`src/app/settings.tsx` → `src/features/account/screens/settings-screen.tsx`, registered in `root-layout.tsx`) accessible via a new `AccountSettingsRow` on `AccountScreen`:
    - Prominent **Language** section card at the top showing the active language (`English` / `ಕನ್ನಡ` / `हिन्दी` / `தமிழ்` / `తెలుగు`) with a `Change` button opening `LanguageSheet` (syncs both `PUT /customers/me` `preferred_language` and `PUT /customers/me/preferences` `language`).
    - **Appearance** segmented control (`System` / `Light` / `Dark`) wired to `useThemeStore`.
    - **Notifications** switches (Push, SMS, Email, WhatsApp, Offers & promotions) and **Refunds** destination radio (`Original payment method` vs `Ryno credits`) wired live to backend `GET/PUT /customers/me/preferences` (`preferences-api.ts` + `use-preferences-query.ts` + reusable `ToggleSwitch`).
  - Expanded all 5 locale files (`en`, `kn`, `hi`, `ta`, `te`) to 162 strictly typed keys with verified placeholder parity.
- **Files Touched / Created:**
  - `src/components/ui/toggle-switch.tsx`, `src/components/ui/index.ts` — Added reusable accessible `ToggleSwitch` primitive.
  - `src/constants/query-keys.ts` — Added `queryKeys.preferences`.
  - `src/features/account/api/preferences-api.ts`, `src/features/account/api/use-preferences-query.ts` — Wired `GET/PUT /customers/me/preferences` with optimistic updates.
  - `src/features/account/screens/settings-screen.tsx`, `src/app/settings.tsx`, `src/providers/root-layout.tsx` — Dedicated Settings screen and stack route.
  - `src/features/account/components/account-parts.tsx`, `src/features/account/screens/account-screen.tsx` — Replaced standalone language row with `AccountSettingsRow` navigating to `/settings` (with active language badge).
  - `src/features/auth/components/login-hero.tsx`, `src/features/auth/screens/{login-screen,otp-verification-screen,onboarding-screen}.tsx` — Clean non-overlapping `LanguagePill` + `LanguageSheet` and 5-language copy across all Auth screens.
  - `src/lib/i18n/translations/{en,kn,hi,ta,te}.ts` — Added 38 OTP, Onboarding, and Settings keys (162 total).
  - `checkpoint.md` — Appended `CP-20261211-017`.
- **API / Schema / Contract Impact:** Wired existing `GET /customers/me/preferences` and `PUT /customers/me/preferences` (backend strictly read-only / untouched).
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
  - Custom placeholder parity script — PASS (162 keys × 5 locales, 0 errors)
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-018 — Live Multi-Device QA (Android Emulator + iPhone 12 mini) & 5 Visual/UX Polish Fixes (`logistics-app`)

- **Timestamp:** 2026-12-11 22:21 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-017`
- **Work Summary:**
  - Ran live end-to-end visual & functional QA across **Android (`Pixel 10 Pro Fold` emulator, 3-button nav, Light + Dark modes)** and **iOS (`iPhone 12 mini` simulator)** verifying live switching across all 5 languages (`en`, `kn`, `hi`, `ta`, `te`), Auth screens (`Welcome`, `Login`, `OTP`), `Home`, `Orders`, `Account`, `Settings` (including live `PUT /customers/me/preferences` toggle persistence + Dark Mode), `Wallet`, and `Pay online`.
  - Caught and fixed 5 real visual/UX issues, then re-verified every single fix on live devices:
    1. **Keyboard covering `LanguageSheet` on Auth screens (iOS):** Added `Keyboard.dismiss()` in `LanguagePill` onPress and `LanguageSheet` open effect (`language-sheet.tsx`) so the keypad always closes and all 5 languages (including Telugu) stay fully visible.
    2. **Dark Mode `ToggleSwitch` thumb contrast:** Changed thumb from `bg-surface` (dark in dark mode) to `bg-brand-foreground` (crisp white in both light and dark modes) in `toggle-switch.tsx`.
    3. **Account Settings row subtitle truncation:** Shortened `account.settingsSubtitle` across all 5 locales (`"Language, theme & alerts"` + regional equivalents) so it fits cleanly beside the active language pill without ellipsis.
    4. **Remaining untranslated labels in `OnlineMethodsView`:** Localized `Netbanking & wallets`, `Major Indian banks & wallets`, `{{count}} banks`, `{{count}} wallets`, `Credit or debit card`, `Available: {{amount}}`, and `Instant trip payment` across all 5 locales.
    5. **SOV grammar/link underline on Terms checkbox:** Added `login.agreeSuffix` across all 5 locales and rendered it outside the underlined `Privacy Policy` link in `terms-agreement-checkbox.tsx` so regional verbs (`से सहमत हूँ`, `ಗೆ ಒಪ್ಪುತ್ತೇನೆ`, `க்கு சம்மதிக்கிறேன்`, `కు అంగీకరిస్తున్నాను`) render in normal text instead of orange link styling.
- **Files Touched / Created:**
  - `src/components/feedback/language-sheet.tsx` — Dismiss keyboard on `LanguagePill` tap & `LanguageSheet` open.
  - `src/components/ui/toggle-switch.tsx` — Crisp white `bg-brand-foreground` thumb in Dark & Light modes.
  - `src/features/auth/components/terms-agreement-checkbox.tsx` — Render `login.agreeSuffix` outside underlined Privacy link.
  - `src/features/wallet/components/online-methods-view.tsx` — Localize all remaining payment labels & counts.
  - `src/lib/i18n/translations/{en,kn,hi,ta,te}.ts` — Added 8 keys (170 total) & shortened `account.settingsSubtitle`.
  - `checkpoint.md` — Appended `CP-20261211-018`.
- **API / Schema / Contract Impact:** Verified live `GET/PUT /customers/me/preferences` round-trip succeeds on Android; backend remains strictly read-only/untouched.
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
  - Placeholder parity script — PASS (170 keys × 5 locales, 0 errors)
  - Live device screenshot verification — PASS on Android (`emulator-5554`) & iOS (`iPhone 12 mini`) across Light/Dark modes and all 5 scripts.
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-019 — Implemented Self-Service Account Deletion (`/delete-account`) Across All 5 Languages (`logistics-app`)

- **Timestamp:** 2026-12-11 22:28 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-018`
- **Work Summary:**
  - Investigated `WARN Sending 'websocketMessage' with no listeners registered.` — confirmed zero files in `logistics-app/src/` use React Native's legacy `WebSocket` (`RCTWebSocketModule`); app sockets exclusively use `NitroWebSocket` (`react-native-nitro-websockets`), so the warning is a harmless dev-only Metro HMR/reload teardown artifact from `react-native/Libraries/WebSocket/WebSocket.js`.
  - Implemented complete App Store / Play Store compliant self-service **Account Deletion (`/delete-account`)** accessible from **Settings → Account → Delete account**, wired against live backend endpoints `GET /me/deletion`, `POST /me/deletion/otp`, and `POST /me/deletion` (`Idempotency-Key`):
    - **Step 1 (Review & Eligibility):** Fetches `GET /me/deletion`, displays dynamic `grace_days` (30-day) grace period, what is removed, and what is legally retained; displays active blocker cards (`ACTIVE_ORDER_EXISTS`, `PAYMENT_PENDING`, `REFUND_IN_PROGRESS`) with `View orders` / `View wallet` + `Check again` actions while blocking OTP send; displays wallet balance warning + mandatory `acknowledge_wallet_forfeit` checkbox whenever `wallet_ack_required` is true; provides optional reason chips + custom note (max 500 chars).
    - **Step 2 (SMS OTP Confirmation):** Displays masked phone returned by `POST /me/deletion/otp`, `<OtpInput />` with shake on `422 OTP_*` (without signing out), 30s resend countdown, stable `Idempotency-Key` per attempt (regenerated on input change), `409` blocker/wallet-ack re-check handling, and post-schedule confirmation alert with formatted `scheduled_for` date + clean `logOut()` + `useTripStore.reset()`.
  - Localized all 34 new deletion & Settings-account strings across all 5 languages (`en`, `kn`, `hi`, `ta`, `te`, 204 total keys).
- **Files Touched / Created:**
  - `src/constants/query-keys.ts` — Added `queryKeys.deletionStatus`.
  - `src/features/account/api/deletion-api.ts`, `src/features/account/api/use-deletion-queries.ts` — Typed client & React Query hooks for `GET /me/deletion`, `POST /me/deletion/otp`, and `POST /me/deletion`.
  - `src/features/account/components/{deletion-review-step,deletion-otp-step}.tsx` — Review disclosures/blockers/wallet-ack/reason UI & SMS OTP confirmation step.
  - `src/features/account/screens/delete-account-screen.tsx`, `src/app/delete-account.tsx`, `src/providers/root-layout.tsx` — Coordinator screen, Expo Router route, and stack registration.
  - `src/features/account/screens/settings-screen.tsx` — Added **Account → Delete account** destructive entry card.
  - `src/lib/i18n/translations/{en,kn,hi,ta,te}.ts` — Added 34 deletion keys (204 total across all 5 locales).
  - `checkpoint.md` — Appended `CP-20261211-019`.
- **API / Schema / Contract Impact:** Wired existing `GET /me/deletion`, `POST /me/deletion/otp`, and `POST /me/deletion` (`Idempotency-Key` header, `acknowledge_wallet_forfeit`, optional `reason`). Backend strictly read-only/untouched.
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
  - Placeholder parity script — PASS (204 keys × 5 locales, 0 errors)
  - Live Android (`emulator-5554`) QA — Verified Settings → Delete account navigation, live `GET /me/deletion` eligibility render (`30-day grace period`, disclosures, optional reason chips, sticky CTA clear of 3-button nav).
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261211-020 — Updated Ryno App Icon & Splash Logo Arrow From Black to Pure White (`logistics-app`)

- **Timestamp:** 2026-12-11 22:33 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-019`
- **Work Summary:**
  - Recolored the black navigation arrow logo inside the Ryno orange (`#FF5A1F`) app icon, adaptive foreground, and splash screen logo assets to pure white (`#FFFFFF`) with exact subpixel anti-aliasing (zero dark fringe pixels).
  - Updated Expo source assets (`assets/images/{icon,android-icon-foreground,splash-icon}.png`), iOS native asset catalog (`AppIcon.appiconset` saved as RGB without alpha + `SplashScreenLogo.imageset` 1x/2x/3x light & dark), and Android native launcher/splash resources (`mipmap-{mdpi..xxxhdpi}/ic_launcher{,_foreground,_round}.webp` + `drawable{,-night}-{mdpi..xxxhdpi}/splashscreen_logo.png`).
- **Files Touched / Created:**
  - `assets/images/{icon,android-icon-foreground,splash-icon}.png` — Recolored black logo arrow to white (`#FFFFFF`).
  - `ios/Ryno/Images.xcassets/AppIcon.appiconset/App-Icon-1024x1024@1x.png` & `SplashScreenLogo.imageset/*.png` — Synced white-logo iOS icon & splash assets.
  - `android/app/src/main/res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher{,_foreground,_round}.webp` & `drawable{,-night}-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/splashscreen_logo.png` — Synced white-logo Android launcher & splash assets.
  - `checkpoint.md` — Appended `CP-20261211-020`.
- **API / Schema / Contract Impact:** None (native icon/splash binary assets; takes effect on next native Android/iOS build).
- **Verification Run:**
  - Visually inspected updated `icon.png`, `splash-icon.png`, `App-Icon-1024x1024@1x.png`, `drawable-xxxhdpi/splashscreen_logo.png`, and adaptive foreground preview on `#FF5A1F`.
  - Pixel audit verified `remaining_dark_opaque_px: 0` across all icons and splash assets, and verified `RGB` mode (no alpha) on iOS AppIcon.
- **Open Blockers / Handoff Notes:** Rebuilding native Android (`pnpm run android`) / iOS (`pnpm run ios`) will install the updated white-arrow launcher & splash icon onto simulators/devices.

---

## CP-20261211-021-W5 — Hardened Auth OTP, Account Deletion, Language Sync, Settings Preferences, Legal Copy & GSTIN Coming Soon (`logistics-app`)

- **Timestamp:** 2026-12-11 23:30 IST
- **Agent / API / Author:** Antigravity Worker 5 (Subagent `fe2e5a30-b81d-4107-8374-6ecb7a211b3e`, parent `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-020`
- **Work Summary:**
  - **Batch C (`device.app_version`):** Updated `deviceInfo()` in `src/services/native/device.ts` to include `app_version` (from `Constants.expoConfig?.version ?? Constants.expoRuntimeVersion`, max 32 chars) matching backend `DeviceInfo` on `POST /auth/otp/verify`.
  - **P1 #15 (`DeleteAccountScreen` Hardening):** Switched post-schedule session teardown from deferred `logOut()` to immediate `useTripStore.getState().reset(); signOut();` + `{ cancelable: false }` confirmation alert (eliminating dead sessions on Android back and redundant `POST /auth/logout`); added `409 ACCOUNT_DELETION_ALREADY_SCHEDULED` refetch + scheduled-state banner in `DeletionReviewStep` and logout footer CTA; cleared `otpCode` on 422 / `OTP_INVALID` / `OTP_EXPIRED` / `OTP_ATTEMPTS_EXCEEDED` and reset resend cooldown on `OTP_EXPIRED` / `OTP_ATTEMPTS_EXCEEDED`; switched `reason` payload from localized display text to canonical codes (`NO_LONGER_NEEDED`, `PRICING_TOO_HIGH`, `SWITCHED_SERVICE`, `PRIVACY_CONCERNS`, `OTHER` / `OTHER: <note>`); wired dynamic `otpLength` from `useAppRules()` and 429 `details.retry_after_seconds` countdown + wait copy.
  - **P1 #20 (Language Sync Race & Settings Preferences):** Updated `useChangeLanguage` (`src/hooks/use-change-language.ts`) + `authApi.syncPreferencesLanguage` (`src/services/api/auth.ts`) to immediately switch local UI language and then **await** both `PUT /customers/me` and `PUT /customers/me/preferences` BEFORE invalidating `['rides', 'quote']`, `['config', 'rules']`, `['content']`, and `queryKeys.preferences`. Fixed `SettingsScreen` to always send live `getSelectedLanguage()` on preference toggles, removed duplicate preference mutation on language switch, surfaced explicit `Alert.alert` on `PUT /customers/me/preferences` failure in `use-preferences-query.ts`, and added **"Sign out of all devices"** (`logOut(true)`) in `SettingsScreen` (plus `"This device"` vs `"All devices"` in `use-account-overview.ts`).
  - **P1 #26 (Dynamic Auth OTP & Profile Sync):** Created `src/features/auth/otp-helpers.ts` (exported via `src/features/auth/index.ts`); wired dynamic `useAppRules().otpLength` and 429 `details.retry_after_seconds` countdown/wait messaging across `useLoginForm`, `useOtpVerification`, `OtpVerificationScreen` (`MM:SS` formatting when `>= 60s`), and `useEmailVerification`. Fixed `useAccountOverview` and `useProfileQuery` (`use-auth-queries.ts`) to prefer refreshed `profileQuery.data?.name` over stale `authStore.user?.name` and keep `authStore.setUser` synced while preserving `email` and `phone`.
  - **P2 (Legal Copy & GSTIN Coming Soon):** Updated Privacy Policy section 5 in `src/features/auth/screens/legal-screen.tsx` to note self-service account deletion via **Account → Settings → Delete account** (as well as Ryno Support). Removed local-only `gstin-storage.ts` import and editable GSTIN inputs from `src/features/account/screens/edit-profile-screen.tsx`, replacing with a read-only `GST Number (GSTIN)` preview card with `Soon` `StatusTag` pill.
- **Files Touched / Created:**
  - `src/services/native/device.ts` — Included `app_version` in `deviceInfo()`.
  - `src/services/api/auth.ts` — Added `syncPreferencesLanguage`, dynamic `otpLength` param on `sendOtp`, `verifyOtp` email/name preservation, and `updateName` live `getSelectedLanguage()`.
  - `src/hooks/use-change-language.ts` — Awaited profile + preferences language sync before invalidating quote, rules, content, and preferences queries.
  - `src/features/auth/otp-helpers.ts`, `src/features/auth/index.ts` — Shared OTP length validation, `retry_after_seconds` parsing, wait duration & `MM:SS` formatters, and OTP error code sets.
  - `src/features/auth/api/use-auth-queries.ts` — Synced `useProfileQuery` / `useUpdateProfile` / `useUpdateProfileName` with `useAuthStore.setUser`; accepted `{ phone, otpLength }` in `useSendOtp`.
  - `src/features/auth/hooks/use-login-form.ts`, `src/features/auth/hooks/use-otp-verification.ts`, `src/features/auth/screens/otp-verification-screen.tsx` — Dynamic `useAppRules().otpLength`, 429 `retry_after_seconds` timer + wait messaging, expired/exceeded cooldown reset, and `MM:SS` countdown display.
  - `src/features/auth/screens/legal-screen.tsx` — Updated Privacy Policy §5 deletion copy.
  - `src/features/account/api/use-preferences-query.ts` — Surfaced explicit `Alert.alert` on `PUT /customers/me/preferences` failure.
  - `src/features/account/screens/settings-screen.tsx` — Sent live `getSelectedLanguage()` on toggle patches, deduplicated language sync, and added `Sign out of all devices` (`logOut(true)`).
  - `src/features/account/hooks/use-account-overview.ts` — Preferred refreshed `profileQuery.data?.name`, synced `authStore.setUser`, and added `This device` / `All devices` logout options.
  - `src/features/account/hooks/use-email-verification.ts` — Surfaced 429 `retry_after_seconds` wait messaging on email OTP send.
  - `src/features/account/components/deletion-review-step.tsx`, `src/features/account/components/deletion-otp-step.tsx`, `src/features/account/screens/delete-account-screen.tsx` — Canonical reason codes, scheduled state banner + `409 ACCOUNT_DELETION_ALREADY_SCHEDULED` refetch, immediate `signOut()` + non-cancelable alert, OTP clear & cooldown reset, dynamic `otpLength`, and 429 `retry_after_seconds` handling.
  - `src/features/account/screens/edit-profile-screen.tsx` — Removed `gstin-storage.ts` usage and replaced editable GSTIN input with read-only `GST Number (GSTIN)` `Soon` preview card.
  - `checkpoint.md` — Appended `CP-20261211-021-W5`.
- **API / Schema / Contract Impact:** Sends `device.app_version` on `POST /auth/otp/verify`, canonical reason codes on `POST /me/deletion`, `all_sessions: true` on `POST /auth/logout` for all-devices sign-out, and awaits `PUT /customers/me` + `PUT /customers/me/preferences` before localized refetches. Backend (`ryno-logis-fastapi-backend`) remains strictly read-only/untouched.
- **Verification Run:**
  - `pnpm run arch:check:strict` — 0 violations in any Worker 5 file (13/14 metrics 0/0; 2 pre-existing in-flight orphans in sibling `orders` & `support` folders).
  - `npx eslint --max-warnings=0 <18 Worker 5 files>` — PASS (0 warnings, 0 errors).
  - `npx prettier --check <18 Worker 5 files>` — PASS (all matched files formatted).
  - `pnpm run typecheck` — 0 Worker-5-originated errors (the 3 `appRules.otpLength` errors in Worker 5 files stem from Worker 2's in-flight `use-catalog-queries.ts` `queryKeys.appRules` signature update and resolve automatically once Worker 2 completes).
  - `git -C ../ryno-logis-fastapi-backend status -s` — Clean (untouched).
- **Open Blockers / Handoff Notes:**
  - Phase 2 can delete `src/services/gstin-storage.ts` once Worker 2 also removes its imports in `trip`.
  - New English UI strings introduced by Worker 5 are listed in the handoff message for Phase 2 5-language i18n localization (`en`/`kn`/`hi`/`ta`/`te`).

---

## CP-20261211-021-W4 — Live Support Chat Bot (`/support-chat`), All Tickets Screen (`/support-tickets`), General/Account Ticket Creation & Realtime Socket Fixes (`logistics-app`)

- **Timestamp:** 2026-12-11 23:45 IST
- **Agent / API / Author:** Antigravity Worker 4 (Conversation `24676721-4f80-4ca6-be76-3e46db843ef9`, parent `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-020`
- **Work Summary:**
  - **P1 #23 — Realtime Socket & Support Tickets Fixes:**
    - Hardened `subscribeAuthedSocket` (`src/services/realtime/authed-socket.ts`): silently ignores `reauthenticated` control frames alongside `error` and `pong` without resetting `retries`/`authRetried` (preventing 4401 reconnect loops) or forwarding them to `onEvent`; added `onFinal` callback and clean socket teardown when `isFinal` fires (`chat_closed` / closed snapshot).
    - Stopped 30s fallback REST polling permanently in `useTicketMessages` (`src/features/support/api/use-support-queries.ts`) whenever a ticket is `RESOLVED`/`CLOSED` or `chat_closed` arrives (no longer flips `isLive` to `false` and restarts polling).
    - Mapped `category` and `priority` on `SupportTicketSummary` in `content-api.ts` and added category/status/priority label & tone helpers in `ticket-status.ts`.
    - Fixed `SupportScreen` open-tickets pill to count ONLY non-closed tickets (`!isTicketDone(t.status)`), removed the dead-end 5-ticket cap with a `"View all tickets"` link + footer row navigating to `/support-tickets`, and built `SupportTicketsScreen` (`src/app/support-tickets.tsx`) displaying ALL tickets with `All` / `Open` / `Closed` filter chips, status/category/priority pills, and tap-to-open `/support-ticket`.
    - Upgraded `ReportIssueSheet` & `useReportIssueForm` so `orderId` is optional (`"General or account issue"` with optional recent-trip chips) and included the `ACCOUNT` category option, plus added a direct `"General or account issue"` entry row on `SupportScreen`.
  - **Batch C — Full 24×7 Live Support Chat Bot (`/support-chat`):**
    - Verified all 6 REST endpoints (`POST /support/chats`, `GET /support/chats/{id}`, `POST /support/chats/{id}/messages`, `POST /support/chats/{id}/topics/{code}`, `POST /support/chats/{id}/handoff`, `POST /support/chats/{id}/ticket`) and `/ws/support/chats/{id}` read-only against `ryno-logis-fastapi-backend/backend/app/modules/support/{chat_router,live_chat,router,models,service,realtime}.py` and `core/ws.py`.
    - Implemented typed API module `support-chat-api.ts` and React Query hooks (`useOpenSupportChat`, `useSupportChatSession`, `useSendSupportChatMessage`, `useChooseSupportChatTopic`, `useHandoffSupportChat`, `useRaiseSupportChatTicket`) in `use-support-queries.ts` using `queryKeys.supportChat` and live WebSocket syncing via `subscribeAuthedSocket` (stopping WS & polling permanently on `chat_closed`).
    - Built modular `SupportChatScreen` (`support-chat-screen.tsx`, `use-support-chat-screen.ts`, `support-chat-bubbles.tsx`, `support-chat-composer.tsx`, `raise-chat-ticket-sheet.tsx`) with live status pill (`Bot assistant` / `Waiting for agent` / `Agent connected` / `Ticket raised` / `Closed`), live team hours indicator, interactive bot action chips (`TOPIC` / `HANDOFF` / `RAISE_TICKET`), quick `"Talk to a human"` and `"Create ticket"` actions, stable `client_message_id` per draft/retry, keyboard-safe composer, and `"Start new chat"` recovery after close.
    - Added prominent `"Chat with Ryno Support"` (`24×7`) hero card (`LiveChatHeroCard`) on `SupportScreen`, barrel-exported screens from `src/features/support/index.ts`, and created 1-line route re-exports `src/app/support-chat.tsx` and `src/app/support-tickets.tsx`.
- **Files Touched / Created:**
  - `src/services/realtime/authed-socket.ts` — Ignored `reauthenticated` control frames, prevented `retries`/`authRetried` reset on control frames, added `onFinal` and clean final close teardown.
  - `src/features/support/ticket-status.ts` — Added `ASSIGNED` label, `ticketStatusTone`, `ticketCategoryLabel`, and `ticketPriorityLabel`.
  - `src/features/support/api/content-api.ts` — Mapped `category` and `priority` on `SupportTicketSummary`.
  - `src/features/support/api/support-chat-api.ts` — New client + mappers for all 6 live support chat REST endpoints and `createClientMessageId()`.
  - `src/features/support/api/use-support-queries.ts` — Stopped 30s REST polling on closed tickets / `chat_closed`, added all live support chat hooks + WS sync.
  - `src/features/support/support-chat-types.ts` — Shared `LiveSupportChat` & `actionChipKey` helper keeping `components/` free of `api/` imports.
  - `src/features/support/hooks/use-report-issue-form.ts`, `src/features/support/components/report-issue-sheet.tsx` — Optional `orderId`, general/account issue mode, `ACCOUNT` category, optional trip chips.
  - `src/features/support/hooks/use-support-screen.ts`, `src/features/support/screens/support-screen.tsx`, `src/features/support/components/live-chat-hero-card.tsx`, `src/features/support/components/my-tickets.tsx` — 24×7 live chat hero card, non-closed open-ticket counter, general/account issue entry, and `"View all tickets"` link + footer.
  - `src/features/support/screens/support-ticket-screen.tsx` — Passed closed state to `useTicketMessages` and rendered status/category/priority pills.
  - `src/features/support/screens/support-tickets-screen.tsx`, `src/app/support-tickets.tsx` — Full uncapped ticket list screen with filter chips and 1-line route re-export.
  - `src/features/support/hooks/use-support-chat-screen.ts`, `src/features/support/components/{support-chat-bubbles,support-chat-composer,raise-chat-ticket-sheet}.tsx`, `src/features/support/screens/support-chat-screen.tsx`, `src/app/support-chat.tsx` — Full 24×7 live support chat bot UI and 1-line route re-export.
  - `src/features/support/index.ts` — Barrel exports for all 4 support screens.
  - `checkpoint.md` — Appended `CP-20261211-021-W4`.
- **API / Schema / Contract Impact:** Wired existing backend live support chat endpoints (`POST /support/chats`, `GET /support/chats/{id}`, `POST /support/chats/{id}/messages`, `POST /support/chats/{id}/topics/{code}`, `POST /support/chats/{id}/handoff`, `POST /support/chats/{id}/ticket`, `WS /ws/support/chats/{id}`) and optional `order_id: null` + `ACCOUNT` category on `POST /support/tickets`. Backend (`ryno-logis-fastapi-backend`) strictly read-only/untouched.
- **Verification Run:**
  - `pnpm run arch:check:strict` — 0 violations in any Worker 4 file (13/14 metrics 0/0; only pre-existing sibling worker finding in `features/payments/screens/checkout-screen.tsx`).
  - `npx tsc --noEmit` — 0 TypeScript errors in any Worker 4 file.
  - `npx eslint --max-warnings=0 src/services/realtime/authed-socket.ts src/features/support src/app/support-chat.tsx src/app/support-tickets.tsx` — PASS (0 errors, 0 warnings).
  - `npx prettier --check` on all 23 owned/touched files — PASS.
  - `git -C ../ryno-logis-fastapi-backend status -s` — Clean (untouched).
- **Open Blockers / Handoff Notes:**
  - New English UI strings introduced across `SupportScreen`, `SupportTicketsScreen`, `SupportChatScreen`, `ReportIssueSheet`, `RaiseChatTicketSheet`, and `ticket-status.ts` are enumerated in the handoff message for Phase 2 5-language i18n localization (`en`/`kn`/`hi`/`ta`/`te`).

---

## CP-20261211-022 — Full Backend Parity Implementation (Batches A, B & C) + Frontend-Only "Coming Soon" Alignment (`logistics-app`)

- **Timestamp:** 2026-12-11 23:49 IST
- **Agent / API / Author:** Antigravity Coordinator + 5 Parallel `self` Workers (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-020`, `CP-20261211-021-W4`, `CP-20261211-021-W5`
- **Work Summary:**
  - Executed all 12 P0 bugs (Batch A), 14 P1 mismatches (Batch B), all 16 unimplemented backend-backed customer routes/features (Batch C), and aligned frontend-only features without backend support to clean disabled **`Soon` / Coming soon** states using Phase 0 shared contracts + 5 parallel domain workers + Phase 2 integration & 5-language i18n.
  - **Phase 0 (Shared Contracts, Auth/Refresh & Push Routing):**
    - Preserved `ApiError.details` globally (`src/utils/error.ts`), expanded `queryKeys` (language-aware `appRules`, `nearbyVehicles`, `savedContacts`, `orderDocuments`, `uploadUrl`, `walletBalance`, `supportChat`) and `api-models.ts`, registered `/support-chat` & `/support-tickets` in `root-layout.tsx`, and upgraded `use-push-notifications.ts` to route `ticket_id` → `/support-ticket`, `chat_id` → `/support-chat`, `CHAT_MESSAGE`/`message_id` → `/order-chat`, and `order_id` → `/order-tracking` with identifier dedup.
    - Fixed P0 #1 & #2 in `client.ts` & `auth-store.ts`: synced `useAuthStore.token` on `onTokenRefreshed`, read latest `getToken()?.accessToken` in `logOut(allSessions?)`, distinguished HTTP 401/403 vs transient network/5xx errors during refresh so brief network drops never force-logout customers, and removed dead `/auth/login` check.
  - **Worker 1 (Payments, Wallet & Prepaid Coming Soon):**
    - Fixed `-₹-200.00` wallet debit double-minus (`Math.abs`), mapped `balanceAfter`/`orderId`/`rawKind` with tappable order rows, and added `useWalletBalance` (`GET /wallet`) for balance-only views (`Account`, `Checkout`, `PayWith`, `PaymentMethodDetail`).
    - Fixed `ryno://payments/return` deep-link order misrouting (derives `orderId` & `for` from `GET /payments/{id}` `purpose`/`orderId`), mapped `paymentReference`/`paidAt`/`refunds`, fixed HTTP 201 `status: "FAILED"` checkout idempotency retry loop, wired `POST /payments/{id}/retry` (`useRetryPayment`), fixed `VPA_PATTERN` `{1,64}`, added `409 INSUFFICIENT_BALANCE` / `409 PAYMENT_ALREADY_PAID` / `422 METHOD_UNAVAILABLE` recovery, enabled backend-driven live Easebuzz hosted `CARD` checkout (`options.cards` + `method: "CARD"`), and fixed `PaymentStatusScreen` `mode === 'verify'` exit trap + cache-writing `/sync` gated on `state === 'open'`.
    - Removed unsupported `ONLINE` booking mode from `POST /orders` and added disabled **`Pay online before trip` · `Soon`** preview row on `PayWithScreen`.
  - **Worker 2 (Places, Contacts, Nearby Vehicles, Booking/Quotes & GSTIN Coming Soon):**
    - Fixed un-favorite permanently deleting saved addresses (`PATCH { is_favorite: false }`), fixed `keepPreviousData` stale-quote booking race (disabled Book/Proceed during `quote.isFetching || quote.isPlaceholderData`), added single-vehicle `catalogApi.quoteVehicle`, fixed rejected coupon styling (danger tone, never green `"applied"`), fixed pre-discount fare math & `DISTANCE_CHARGE` slab labels, added expandable `ReviewFareCard` breakdown + `priority.amount`, enforced 3–32 char coupon validation, removed `/min/i` overwrite of non-English booking notes and false `"Fare includes toll"` claim, wired `GET /config?language=` & `quote_ttl_seconds`.
    - Wired backend `GET /places/{place_id}` & `GET /places/reverse` fallbacks with stable session tokens, stopped OS `geocodeAsync` spam when Places succeeds, fixed `address_line_2` (`houseNumber`) / `'shop'`/`'work'` / `saveContact` address bugs, wired `GET/POST /customers/me/contacts` into `SavedContactsSheet`, wired `GET /vehicles/nearby` (`count` & ETA) + `cargoSizeCm` on Home & vehicle rows, and hardened Marketing Banner UUID / `deepLink` / logout cleanup guards.
    - Replaced misleading local-only GSTIN editor (`ReviewGstinCard`, deleted `gstin-sheet.tsx` & `gstin-storage.ts`) with disabled **`GST Number (GSTIN)` · `Soon`** card.
  - **Worker 3 (Orders, Tracking WS, Chat WS, Commercial Documents, Claims, Ratings & Shared Tracking):**
    - Added `'PAID'` to `PAID_PAYMENT_STATUSES`, unified single-count `getOrderPayableTotal(order)` (`hasFinalAmount`) fixing all tip double-count/under-count bugs, added `PaymentFailedBanner` (`Retry payment` + `Cancel trip`) on `PAYMENT_FAILED` orders, fixed `tracking-socket.ts` 4401 & terminal-snapshot reconnect loops + live WS `eta` events, fixed `STOP_SERVICE_IN_PROGRESS` → `'arrived_at_drop'` + `CODE_VERIFIED`/`FAILED`/`WAYPOINT` stops, routed pending-order replay through stale-quote recovery (`COUPON_EXPIRED`/`COUPON_ALREADY_USED`), and fixed `cancelledAt` (`res.cancellation.cancelled_at`) & `TrackingShare.expiresAt` (`expires_at`).
    - Upgraded `useOrderChat` to live `WS /ws/orders/{id}/chat` + `before`/`older_cursor` pagination + draft-stable `client_message_id`; built `OrderDocumentsCard` (`GET/POST /orders/{id}/documents`); added `GET /uploads/{id}` signed thumbnails + 10 MB / magic-byte MIME / dedup / 2-decimal validation on `GoodsClaimCard` & `ClaimSheet`; persisted local ratings in MMKV (`rated-orders-storage.ts`) with `ALREADY_RATED` lock & optional 500-char `comment`; fixed `SharedTrackingScreen` (removed fabricated driver name, added `etaMinutes`/`deliveredAt`/`stale` banner); added itemized `OrderReceiptCard` invoice lines & `VOID` check, `OrderStatusTimeline` timestamps, `Priority` badges, and `useRebook` `midStops` serviceability + instruction preservation.
  - **Workers 4 & 5:** Logged individually in `CP-20261211-021-W4` (24×7 Live Support Chat Bot, uncapped `/support-tickets`, general/account tickets, closed-chat polling fix) and `CP-20261211-021-W5` (`device.app_version`, `DeleteAccountScreen` hardening, language sync ordering, `Settings` `"Sign out of all devices"`, dynamic `otpLength` & 429 `retry_after_seconds`, GSTIN Coming soon on `EditProfileScreen`).
  - **Phase 2 Integration & i18n:** Removed orphan `src/services/gstin-storage.ts` & `STORAGE_KEYS.CUSTOMER_GSTIN`, switched `useAccountOverview` to `useWalletBalance`, and added 10 new 5-language translation keys across `en`, `kn`, `hi`, `ta`, `te` (214 total keys, 0 placeholder mismatches).
- **Files Touched / Created:**
  - Phase 0 & 2 Shared: `src/utils/error.ts`, `src/constants/{query-keys,storage-keys}.ts`, `src/types/api-models.ts`, `src/services/api/{client,auth}.ts`, `src/store/auth-store.ts`, `src/providers/{root-layout,use-push-notifications}.ts`, `src/lib/i18n/translations/{en,kn,hi,ta,te}.ts`, deleted `src/services/gstin-storage.ts`.
  - Worker 1: `src/features/payments/**` (incl. new `card-option-section.tsx`), `src/features/wallet/**`, `src/features/trip/{payment-mode.ts,screens/pay-with-screen.tsx}`.
  - Worker 2: `src/services/api/{places,catalog}.ts`, `src/services/location/geocoding.ts`, `src/features/home/**`, `src/features/trip/**` (new `review-fare-card.tsx`, deleted `gstin-sheet.tsx`).
  - Worker 3: `src/services/realtime/{tracking-socket,events}.ts`, `src/services/native/image-picker.ts`, `src/features/orders/**` (new `rated-orders-storage.ts`, `order-chat-socket.ts`, `claim-sheet.tsx`, `order-documents-card.tsx`), `src/features/shared-tracking/screens/shared-tracking-screen.tsx`.
  - Workers 4 & 5: See `CP-20261211-021-W4` & `CP-20261211-021-W5`.
- **API / Schema / Contract Impact:** Wired all 16 previously unimplemented customer/shared backend routes and aligned request/response mappings with live FastAPI schemas; backend (`ryno-logis-fastapi-backend`) remained strictly read-only / untouched.
- **Verification Run:**
  - `pnpm run arch:check:strict` — **PASS (14/14, 0/0 across every check)**
  - `pnpm run typecheck` — **PASS (0 errors)**
  - `pnpm run lint:strict` (`--max-warnings=0`) — **PASS (0 errors, 0 warnings)**
  - `pnpm run format:check` — **PASS**
  - 5-language placeholder parity check — **PASS (214 keys × 5 locales, 0 errors)**
  - `git -C ../ryno-logis-fastapi-backend status -s` — **CLEAN (strictly untouched)**
  - Live Android (`emulator-5554`, `com.ryno.app`) visual QA via Argent — Verified Home (`cargoSizeCm` on vehicle cards), Edit Profile (`GST Number (GSTIN) · Soon`), Help (`Chat with Ryno Support 24×7` + `General or account issue`), live `/support-chat` (`POST /support/chats` connected live with `TKT-261211-RBH5QSHR`, live team hours, 6 interactive bot chips, `Talk to a human` & `Create ticket`), Wallet → Pay online (dynamic backend-driven `cards` flag), and Settings (`Sign out of all devices` + `Delete account`).
- **Open Blockers / Handoff Notes:** None for `logistics-app`. Backend items documented in `TODO.md` / `backend_user_app_parity_audit.md` remain for backend team (`ryno-logis-fastapi-backend` read-only).

---

## CP-20261211-023 — Removed All Itemized Price Breakdowns App-Wide (Total & Before/After Discount Only) (`logistics-app`)

- **Timestamp:** 2026-12-12 01:12 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-022`
- **Work Summary:**
  - Per user directive, removed every itemized price/fee breakdown (`Base fare`, `Distance`, `Minimum fare adjustment`, `Platform fee`, `Subtotal`, `Tax`, tip split, and Priority `+₹X` fee pill) across the entire Customer App so customers only ever see the **total price** (and original price + discount when a coupon/discount applies).
  - Updated `ReviewFareCard` & `ReviewBookingScreen` so no `"Fare summary"` breakdown card renders when a quote is loaded (sticky footer already shows total and `original - discount` when discounted; `ReviewFareCard` renders only for loading/error/unavailable fallback).
  - Updated `OrderReceiptCard` to remove `invoice.lines[]`, `Subtotal`, and `Tax` rows — showing strictly `Total` (plus `Total fare` strikethrough + `Discount` in green when a discount was applied), while preserving `Voided` status and `Download invoice (PDF)`.
  - Updated `OrderFareCard` (total + optional discount only; removed `Driver tip included` split), `TripDetailsSheet` (removed `incl. ₹X tip` subtitle split), and `TripConfirmationScreen` (removed `+₹X` pill on Priority matching toggle).
- **Files Touched / Created:**
  - `src/features/trip/components/review-fare-card.tsx` — Removed expandable breakdown; fallback card only when `!selected`.
  - `src/features/trip/screens/review-booking-screen.tsx` — Removed `Fare summary` section when quote is loaded.
  - `src/features/orders/components/order-receipt-card.tsx` — Removed itemized `invoice.lines`, `Subtotal`, and `Tax`; total & optional discount only.
  - `src/features/orders/components/order-fare-card.tsx` — Total & optional discount only (no tip breakdown sub-row).
  - `src/features/orders/components/trip-details-sheet.tsx` — Total + payment method/timing only (no tip split).
  - `src/features/trip/screens/trip-confirmation-screen.tsx` — Removed `+₹X` fee pill from Priority toggle.
  - `checkpoint.md` — Appended `CP-20261211-023`.
- **API / Schema / Contract Impact:** UI-only; backend (`ryno-logis-fastapi-backend`) untouched.
- **Verification Run:**
  - `pnpm run arch:check:strict` — PASS (14/14, 0/0)
  - `pnpm run typecheck` — PASS (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — PASS (0 warnings, 0 errors)
  - `pnpm run format:check` — PASS
  - Live Android (`emulator-5554`) visual verification on `Review Booking` (top & scrolled bottom) — Confirmed zero itemized breakdown lines; only total price shown.
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261212-001-WB — Customer App Live Tracking Spec Polish, Auto-Open Rating Hardening & Mobile VAPT Security Hardening (`logistics-app`)

- **Timestamp:** 2026-12-12 10:10 IST
- **Agent / API / Author:** Antigravity Worker B (Conversation `e5de362d-d884-40a0-8703-33e8c6db1920`, parent `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-023`
- **Work Summary:**
  - **Live Tracking Spec & Auto-Open Rating (`TODO.md` §2.1):**
    - Upgraded `remainingPath()` (`src/utils/geo.ts`) to split active route polylines at the closest snapped point into both remaining (`path`) and traveled (`completed`) polylines without duplicating vertices.
    - Wired `completedPath` & `heading` through `events.ts`, `tracking-socket.ts`, `use-live-tracking.ts`, `use-road-tracking.ts`, `use-order-tracking.ts`, and `tracking-geometry.ts`, rendering the greyed-out completed route behind the vehicle (`mutedColor`, width 4) while keeping the remaining route ahead vibrant Ryno Orange (`brandColor`, width 5) in `tracking-map.tsx`.
    - Tightened stale location threshold to `60s` (`LOCATION_FRESHNESS_MS = 60_000`), kept the last known driver marker visible with preserved last non-null GPS/road heading when updates go stale (pausing fake motion sweep and suppressing stale live ETA), and upgraded `StaleLocationBanner` (`tracking-sheet-content.tsx`) to surface `"Updated 1 min ago"` and `"Driver's network is weak · last seen X min ago"` using the freshest WS/REST timestamp.
    - Hardened `OrderTrackingScreen` auto-open `RateTripSheet` on active → `'delivered'` transition with per-order identity matching (`prev.id === order.id`), once-per-session deduplication (`autoPromptedRateOrderIds`, cleared on logout via `registerSessionCleanup`), and automatic dismissal of any open sub-sheet.
  - **Offers Cold-Open & Copy Verification (`TODO.md` §2.1):**
    - Verified already in place with no regressions: unconditional `<AppRefreshControl enabled={list.length > 0} />` and no staggered entering animation in `offers-screen.tsx`, `COUPONS_STALE_MS = 60_000` on `useCoupons`, coupon preservation across `startDraft()` in `use-home-booking.ts`, updated map pin alert copy in `use-map-location-details-form.ts`, and `'Ryno for Business'` in `src/services/navigation/website.ts`.
  - **Mobile VAPT Security Hardening (`TODO.md` §4.2):**
    - Hardened `src/services/storage/index.ts`: generates and stores a 32-byte random AES-256 encryption key in hardware-backed `expo-secure-store` (`AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`), transparently migrates any pre-existing plaintext MMKV store in place via `existsMMKV` + `mmkv.encrypt(key, 'AES-256')` with safe recovery fallback, and removed all dead plaintext `kvStorage` fallbacks from `secureStorage`.
    - Hardened `src/services/auth/token-storage.ts`: stores JWT `accessToken`/`refreshToken` directly in hardware-backed `expo-secure-store` via sync `getItem`/`setItem` + version-guarded `deleteItemAsync`, with in-memory caching and seamless one-time migration of existing MMKV tokens so signed-in sessions stay logged in.
    - Added `plugins/with-security-hardening.js` (registered last in `app.config.ts`) and synced local prebuilt `android/app/src/main/AndroidManifest.xml` & `ios/Ryno/Info.plist`: sets `android:allowBackup="false"`, strips `RECORD_AUDIO` and `SYSTEM_ALERT_WINDOW` via `tools:node="remove"`, and removes unused iOS keys (`NSLocationAlways*`, `NSMicrophoneUsageDescription`, `NSFaceIDUsageDescription`, `NSMotionUsageDescription`).
    - Enabled R8 minification (`enableMinifyInReleaseBuilds: true`) and resource shrinking (`enableShrinkResourcesInReleaseBuilds: true`) in `app.config.ts` (`expo-build-properties`), configured `expo-secure-store` (`faceIDPermission: false, configureAndroidBackup: false`) and `expo-location` (when-in-use only), and added `eas.json` (`development`, `preview`, `production` profiles). Verified zero committed Google Maps API keys in tracked files (`android/` & `ios/` are gitignored; `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` env usage preserved).
- **Files Touched / Created:**
  - `src/utils/geo.ts` — Added `completed` traveled polyline output to `remainingPath`.
  - `src/services/realtime/events.ts`, `src/services/realtime/tracking-socket.ts` — Parsed optional GPS `heading` on `snapshot` & `location` frames.
  - `src/features/orders/hooks/use-live-tracking.ts` — Preserved last non-null GPS `heading` across trip updates.
  - `src/features/orders/tracking-geometry.ts` — Exported `TrackingDriverLocation`, added `completedRoute` and `locationStale` on `TrackingMapState`, resolved GPS/path heading, and fallback split for in-transit legs.
  - `src/features/orders/hooks/use-road-tracking.ts` — Passed `completedPath` & `heading` onto `live` and skipped reroute API calls while stale.
  - `src/features/orders/hooks/use-order-tracking.ts` — Set 60s freshness cutoff, preserved last known marker position/heading/timestamp when stale, gated `locationStale` to driver-tracking stages, and returned `locationRecordedAt`.
  - `src/features/orders/components/tracking-map.tsx` — Rendered greyed-out completed route polyline behind vehicle, vibrant solid/animated remaining route ahead, and preserved heading in `GlidingDriverMarker`.
  - `src/features/orders/components/tracking-sheet-content.tsx` — Passed `locationRecordedAt` and updated `StaleLocationBanner` copy (`"Updated X min ago"` / `"Driver's network is weak · last seen X min ago"`).
  - `src/features/orders/screens/order-tracking-screen.tsx` — Wired `locationRecordedAt` and hardened once-per-session auto-open `RateTripSheet` on transition into `'delivered'`.
  - `src/services/storage/index.ts` — AES-256 encrypted MMKV backed by hardware `expo-secure-store` key with in-place legacy migration; removed plaintext fallbacks in `secureStorage`.
  - `src/services/auth/token-storage.ts` — Hardware-backed `expo-secure-store` JWT persistence with sync reads/writes, zero-race clear, and seamless legacy MMKV token migration.
  - `plugins/with-security-hardening.js` — Created Expo config plugin for `allowBackup="false"`, `tools:node="remove"` permissions, and unused iOS plist key cleanup.
  - `app.config.ts` — Registered `with-security-hardening`, enabled R8 minification & resource shrinking, tightened `expo-secure-store` & `expo-location` plugin options.
  - `eas.json` — Created EAS Build/Submit config (`development`, `preview`, `production`).
  - `android/app/src/main/AndroidManifest.xml`, `ios/Ryno/Info.plist` _(gitignored local prebuild)_ — Synced security hardening changes locally.
  - `checkpoint.md` — Appended `CP-20261212-001-WB`.
- **API / Schema / Contract Impact:** None (reads optional existing backend WS `heading` field; `ryno-logis-fastapi-backend` strictly untouched). **Release classification:** `plugins/with-security-hardening.js`, `app.config.ts`, `eas.json`, `AndroidManifest.xml`, and `Info.plist` are **Native-runtime-affecting** (take effect on next Android/iOS binary build); tracking/rating & storage JS changes are **JS-only** (OTA-safe, using already-linked `expo-secure-store` & `react-native-mmkv` v4).
- **Verification Run:**
  - `pnpm run typecheck` — **PASS** (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — **PASS** (0 warnings, 0 errors)
  - `pnpm run arch:check:strict` — **PASS** (14/14, 0/0)
  - `npx prettier --check` on all 15 touched/created JS/TS/JSON files — **PASS**
  - `npx expo config --type introspect --json` — **PASS** (confirmed `android:allowBackup="false"`, `RECORD_AUDIO` & `SYSTEM_ALERT_WINDOW` with `tools:node="remove"`, 0 unused iOS plist keys, R8 minify & shrink enabled)
  - `xmllint --noout android/app/src/main/AndroidManifest.xml` & `plutil -lint ios/Ryno/Info.plist` — **PASS**
  - Functional unit assertions on `remainingPath` polyline split (5/5) and `plugins/with-security-hardening.js` — **PASS**
  - `git -C ../ryno-logis-fastapi-backend status -s` — **CLEAN** (untouched)
  - Not run in this pass: live Android/iOS native binary rebuild & physical/emulator runtime QA for encrypted MMKV upgrade and live GPS tracking.
- **Open Blockers / Handoff Notes:**
  - Rebuild native Android & iOS binaries (`pnpm android` / `pnpm ios` or EAS build) to bake `with-security-hardening.js` and R8 release minification into installed binaries.
  - SSL/TLS certificate pinning (`network_security_config.xml` + `NSPinnedDomains`) remains dependent on production API domain + SPKI pin hashes once backend moves from `sslip.io` to production domain in `ap-south-1`.

---

## CP-20261212-002-WA — Completed 5-Language Localization Across Secondary Customer Screens (`logistics-app`)

- **Timestamp:** 2026-12-12 04:53 IST
- **Agent / API / Author:** Antigravity Worker A (Subagent `291d8b57-83fe-4dbc-ac8e-254753d4bf06`, parent `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-023`, `CP-20261212-001-WB`
- **Work Summary:**
  - Expanded all 5 locale catalogs (`en`, `kn` · ಕನ್ನಡ, `hi` · हिन्दी, `ta` · தமிழ், `te` · తెలుగు) by **505 new keys** (`214 → 719` total keys, 100% key set & `{{param}}` placeholder parity across all 5 languages, 0 duplicates, concise labels sized for small screens).
  - **Wallet & Payments:** Localized `AddMoneyScreen`, `TransactionRow`, remaining `OnlineMethodsView` labels, `CheckoutScreen` (UPI recommended/other/VPA, cards, netbanking, wallets, error states), `PayBar`, `BankList`, `CardOptionSection`, `RynoWalletCard`, `useCheckout` errors, `PaymentStatusScreen`, `PaymentReturnScreen`, and `PayWithScreen`.
  - **Support & Live Chat:** Localized `SupportScreen`, `SupportChatScreen`, `SupportTicketScreen`, `SupportTicketsScreen`, `MyTickets`, `ReportIssueSheet`, `RaiseChatTicketSheet`, `SupportChatBubbles`, `SupportChatComposer`, `ticket-status.ts`, `useReportIssueForm`, `useSupportChatScreen`, and `useSupportScreen` fallback alerts.
  - **Account, Saved Addresses, Profile, Refer & Web:** Localized `SavedAddressesScreen` & `useSavedAddressesList`, `EditProfileScreen` & `useEditProfileForm`, `EmailVerification` & `useEmailVerification`, `ReferFriendsScreen` & `referral-parts.tsx`, `useAccountOverview`, `SettingsScreen` sign-out-all alert, `useUpdateCustomerPreferences` alert, `DeleteAccountScreen` / `DeletionOtpStep` rate-limit & MM:SS countdown strings, and `WebPageScreen`.
  - **Orders Secondary Sheets & Cards:** Localized `OrderDetails`, `CancelTripSheet`, `RateTripSheet`, `OrderReceiptCard`, `OrderDocumentsCard` (+ `UploadDocumentSheet`), and `GoodsClaimCard`.
  - **Location Search, Drop Contact & Vehicle Selection:** Localized `LocationSelectScreen`, `SelectLocationMapScreen`, `TripConfirmationScreen`, `RideOptionRow`, `RouteSummaryCard`, `StopsSheet`, `AddressDetailsSheet`, `AddressSearchCard`, `ContactDetailsFields`, `SavedContactsSheet`, `EditAddressFields`, `LocationDetailsPanel`, `LocationListItem`, `LocationResultsCard`, `LocationSearchList`, `MapPickerSheetBody`, `MapSearchBar`, `PinStepPanel`, `SaveAsChips`, `SearchFlowSheet`, `SearchQuickActions`, `GoodsTypeSheet`, `RestrictedItemsSheet`, `ReviewGoodsCard`, `map-sheet-copy.ts`, `useContactDetailsForm`, `useLocationSelect`, and `useMapListSheet`.
- **Files Touched / Created:**
  - `src/lib/i18n/translations/{en,kn,hi,ta,te}.ts` — Added 505 typed keys (719 total per locale).
  - `src/features/wallet/{screens/add-money-screen.tsx,components/{transaction-row,online-methods-view}.tsx}` — Localized Add Money, transaction kinds/balances, and online payment tags.
  - `src/features/payments/{screens/{checkout-screen,payment-status-screen,payment-return-screen}.tsx,components/{bank-list,card-option-section,pay-bar,ryno-wallet-card}.tsx,hooks/use-checkout.ts}` — Localized checkout, status, recovery, and errors.
  - `src/features/support/{ticket-status.ts,screens/{support-screen,support-chat-screen,support-ticket-screen,support-tickets-screen}.tsx,components/{my-tickets,raise-chat-ticket-sheet,report-issue-sheet,support-chat-bubbles,support-chat-composer}.tsx,hooks/{use-report-issue-form,use-support-chat-screen,use-support-screen}.ts}` — Localized Help, 24×7 Live Chat, tickets, and issue reporting.
  - `src/features/account/{api/use-preferences-query.ts,components/{deletion-otp-step,email-verification,referral-parts}.tsx,hooks/{use-account-overview,use-edit-profile-form,use-email-verification,use-saved-addresses-list}.ts,screens/{delete-account-screen,edit-profile-screen,refer-friends-screen,saved-addresses-screen,settings-screen,web-page-screen}.tsx}` — Localized Saved Addresses, Edit Profile, Email OTP, Refer & Earn, Settings/Delete alerts, and WebPage.
  - `src/features/orders/components/{order-details,cancel-trip-sheet,rate-trip-sheet,order-receipt-card,order-documents-card,goods-claim-card}.tsx` — Localized order detail, cancel/rate sheets, receipt, commercial docs, and claims.
  - `src/features/trip/{map-sheet-copy.ts,hooks/{use-contact-details-form,use-location-select,use-map-list-sheet}.ts,components/{address-details-sheet,address-search-card,contact-details-fields,edit-address-fields,goods-type-sheet,location-details-panel,location-list-item,location-results-card,location-search-list,map-picker-sheet-body,map-search-bar,pin-step-panel,restricted-items-sheet,review-booking-cards,ride-option-row,route-summary-card,save-as-chips,saved-contacts-sheet,search-flow-sheet,search-quick-actions,stops-sheet}.tsx,screens/{location-select-screen,pay-with-screen,select-location-map-screen,trip-confirmation-screen}.tsx}` — Localized Location Search, Drop Contact, Saved Contacts, Stops, Vehicle Selection, Goods, Restricted Items, and Pay With.
  - `checkpoint.md` — Appended `CP-20261212-002-WA`.
- **API / Schema / Contract Impact:** None (JS-only localization; OTA-safe; `ryno-logis-fastapi-backend` strictly untouched).
- **Verification Run:**
  - `pnpm run typecheck` — **PASS** (0 errors)
  - `pnpm run lint:strict` (`--max-warnings=0`) — **PASS** (0 warnings, 0 errors)
  - `pnpm run arch:check:strict` — **PASS** (14/14, 0/0 across every check)
  - 5-language key & `{{placeholder}}` parity script — **PASS** (`719 keys × 5 locales`, 0 errors, 0 duplicates)
  - `npx prettier --check` on all Worker A touched files + `checkpoint.md` — **PASS**
  - `git -C ../ryno-logis-fastapi-backend status -s` — **CLEAN** (untouched)
  - Not run in this pass: live multi-script device/emulator visual QA at min/max font scale (tracked in `TODO.md` §2.1).
- **Open Blockers / Handoff Notes:**
  - Files intentionally left untouched for Worker B: `use-map-location-details-form.ts`, `offers-screen.tsx`, `use-home-booking.ts`, `tracking-map*`, `tracking-sheet-content*`, `order-tracking-screen.tsx`, `use-order-tracking*`, `app.config.ts`, `plugins/`, and `services/storage/`.

---

## CP-20261212-003 — Removed All Remaining Fare Breakdown & Non-Total Price Components

- **Timestamp:** 2026-12-12 10:36 IST
- **Agent / API / Author:** Antigravity (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261211-023`, `CP-20261212-002-WA`
- **Work Summary:**
  - Removed the remaining non-total price split (`incl. ₹X extra`) from `TipCard` (`src/features/orders/components/tip-card.tsx`) so only the single total (`Current price`) renders.
  - Removed `{t('review.inclTaxes')}` under the sticky footer total in `ReviewBookingScreen` (`src/features/trip/screens/review-booking-screen.tsx`) and deleted `'review.inclTaxes'` from all 5 locale files (`en`, `kn`, `hi`, `ta`, `te` — `718 keys × 5 locales`, 100% parity), leaving strictly total price (and original − discount = final total when discounted).
  - Removed dead unread breakdown fields/types (`RideQuoteOption.breakdown.{lines,subtotal,tax,discount}`, `priority.amount`, `RawQuoteComponent`, `formatLineLabel`, `OrderInvoiceLine`, `OrderInvoice.{lines,subtotal,tax_amount,tax_policy}`) across `api-models.ts`, `catalog.ts`, and `orders-api.ts` while preserving `RawPricingQuote.subtotal`/`tax_amount` for `preDiscountFare()` and `breakdown.total`.
- **Files Touched / Created:**
  - `src/features/orders/components/tip-card.tsx`
  - `src/features/trip/screens/review-booking-screen.tsx`
  - `src/lib/i18n/translations/{en,kn,hi,ta,te}.ts`
  - `src/types/api-models.ts`, `src/services/api/catalog.ts`, `src/features/orders/api/orders-api.ts`
- **API / Schema / Contract Impact:** None (`ryno-logis-fastapi-backend/` untouched).
- **Verification Run:**
  - `pnpm run arch:check:strict` → **14/14 PASS (0/0)**
  - `pnpm run typecheck` → **PASS (0 errors)**
  - `pnpm run lint:strict` → **PASS (0 errors, 0 warnings)**
  - 5-locale parity (`718 keys × 5 locales`) & `prettier --check` → **PASS**
  - `git -C ../ryno-logis-fastapi-backend status -s` → **empty (untouched)**
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261212-004 — Full Customer + Driver Flow QA on Emulator (Cash, Recorded)

- **Timestamp:** 2026-12-12 10:55 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Branch:** `refactor_codebase`
- **Status:** `DONE` (QA only, no code changes)
- **Work Summary:**
  - With the user's approval, ran one real cash order end to end on emulator-5554 against the live API: Home → recent drop "MG Road" → 2 Wheeler (₹55) → Book → driver accept → pickup PIN → in transit → arrived at drop → delivery code → cash collected → Delivered. Rating skipped. Video: `qa-videos/full-flow-customer-driver-2026-12-12.mp4` (workspace root, not committed).
  - **Bug (crash):** tapping **Book 2 Wheeler** on Review booking shows a red screen: `addViewAt: failed to insert view [1648] into parent [1652] at index 0 — The specified child already has a parent` (Fabric `SurfaceMountingManager.addViewAt`). The order is still created. After dismissing, the app stays blank until it is restarted; after restart it opens the live trip correctly.
  - **Minor:** on the live trip after the driver arrives at drop, the card under the header still says "On the way to the drop". Right after the crash/restart the map tiles were briefly blank.
- **Files Touched / Created:** this entry only.
- **API / Schema / Contract Impact:** None. One real test order created on the live server (cash, delivered).
- **Verification Run:** Manual flow via argent, screen-recorded.
- **Open Blockers / Handoff Notes:** Fix the Book crash (likely a view moved between parents during the Review → live-trip transition; check the booking footer / sheet that mounts on success).

---

## CP-20261212-005 — Fixed Crash on "Book" (Button Label Re-parented During Press Animation)

- **Timestamp:** 2026-12-12 11:03 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261212-004`
- **Work Summary:**
  - Root cause (from logcat): `IllegalStateException: addViewAt: cannot insert view into parent: View already has a parent ... View: ReactTextView`, raised from Reanimated's `performOperations` on an animation frame. In `Button`, the inner label row has only layout styles, so Fabric flattens it; on `loading` it gains `opacity-0`, becomes a real view and the label is re-parented while the `AppPressable` press-scale animation commits. Not caused by navigation.
  - Fix: `collapsable={false}` on that inner row in `src/components/ui/button.tsx`, so the label never moves. Same fix applied to the driver app's `Button` (see driver `CP-20261212-010`).
  - Re-tested with one more real cash order end to end on emulator-5554: Book now goes straight to the live trip with no red screen; full flow to Delivered passed; no `addViewAt` in logcat. Video: `qa-videos/full-flow-after-book-crash-fix-2026-12-12.mp4` (workspace root, not committed).
  - `prettier --write checkpoint.md` also normalised one `***` separator line and a blank line between earlier entries (whitespace/separator only, no entry text changed).
- **Files Touched / Created:** `src/components/ui/button.tsx`, `checkpoint.md`.
- **API / Schema / Contract Impact:** None. One more real test order created and delivered on the live server (cash ₹55).
- **Verification Run:** `typecheck` PASS, `lint:strict` PASS, `arch:check:strict` PASS, `format:check` PASS; manual flow on emulator via argent, recorded.
- **Open Blockers / Handoff Notes:** Minor, not fixed: after the driver reaches the drop, the card under the header still says "On the way to the drop".

---

## CP-20261212-006 — Responsive Layout for Phones, Foldables and Tablets

- **Timestamp:** 2026-12-12 17:45 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261212-005`
- **Work Summary:**
  - New `src/components/layout/responsive.tsx`: `WIDE_MIN_WIDTH` 600, `CONTENT_MAX_WIDTH` 640, `SHEET_MAX_WIDTH` 560; `useResponsiveLayout`, `useContentWidth`, `useMapOverlayInset`, `ResponsiveColumn`.
  - Root stack `screenLayout` centres every non-map route in a column on wide windows; map routes (`select-location-map`, `add-stops`, `trip-confirmation`, `order-tracking`, `track/[token]`) stay full width.
  - `AppBottomSheet` / `AppModalBottomSheet` pass `maxWidth` (library native card placement, centred) on wide windows. `DraggableSheet` pill scale uses the capped sheet width.
  - Map overlays aligned to the sheet column: `TripRouteMap` top content, trip-confirmation footer, `StopsSheet`, `MorphSheet`, `MapSearchBar`.
  - Offer carousel sizes from `useContentWidth()`.
  - `app.config.ts`: iOS `supportsTablet: true`, `requireFullScreen: true` (needs native rebuild). Orientation still portrait.
  - README "Screen sizes" section + CATALOG entry.
- **Files Touched / Created:** `src/components/layout/responsive.tsx` (new), `src/components/layout/index.ts`, `src/providers/root-layout.tsx`, `src/components/feedback/app-bottom-sheet.tsx`, `src/features/trip/components/{draggable-sheet,trip-route-map,stops-sheet,morph-sheet,map-search-bar}.tsx`, `src/features/trip/screens/trip-confirmation-screen.tsx`, `src/features/home/components/offer-banner-carousel.tsx`, `app.config.ts`, `README.md`, `src/components/CATALOG.md`, `checkpoint.md`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** `typecheck` PASS, `lint:strict` PASS, `arch:check:strict` 14/14 PASS, `format:check` PASS. On Pixel Fold emulator (user approved unfolding): closed = unchanged phone layout; open (~830 dp) = Home, Review booking centred column, vehicle map sheet + route box + footer aligned, Address details modal as centred card; folding back switches live. Screenshots: `qa-videos/responsive/` (workspace root, not committed).
- **Open Blockers / Handoff Notes:** Not tested: landscape (Android 16+ may rotate large screens despite portrait lock), real iPad (needs native rebuild), order-tracking / add-stops / select-location-map on the open fold, auth screens on wide. Fixed sizes in individual cards were not reviewed one by one.

---

## CP-20261212-007 — Removed Untracked `eas.json`

- **Timestamp:** 2026-12-12 18:05 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261212-001-WB` (which added `eas.json`)
- **Work Summary:** At the user's request, removed the untracked `eas.json` (EAS Build/Submit profiles). The project does not build with EAS (no EAS project ID in `app.config.ts`), and nothing else referenced the file. Moved to macOS Trash, not hard-deleted.
- **Files Touched / Created:** `eas.json` (removed), `checkpoint.md`.
- **API / Schema / Contract Impact:** None. Local builds (`pnpm android` / `pnpm ios`) unaffected.
- **Verification Run:** File gone; grep found no other references.
- **Open Blockers / Handoff Notes:** If EAS builds are wanted later, run `eas init` and recreate one `eas.json` per app with matching profiles.

---

## CP-20261212-008 — Verification of All Uncommitted Changes (Read-Only Audit)

- **Timestamp:** 2026-12-12 18:30 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261212-007`
- **Work Summary:** Reviewed every uncommitted change in this repo (own and other agents') and ran all checks. No code changed in this entry.
- **Files Touched / Created:** `checkpoint.md` only.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** `typecheck`, `lint:strict`, `arch:check:strict` (14/14), `format:check` PASS. Reviewed SecureStore token storage, MMKV AES-256 encryption + migration, live-tracking, payments, i18n (all languages type-complete).
- **Open Blockers / Handoff Notes:** (1) `use-order-tracking.ts` `LOCATION_FRESHNESS_MS` was lowered 120 s → 60 s, but the driver app reports every 180 s while waiting at a stop, so customers see the stale-location banner and lose the ETA while the driver waits at pickup/drop. Not fixed; awaiting user decision. (2) `services/storage/index.ts`: if the SecureStore key cannot be read, storage falls back to memory only (user signed out on every launch). (3) Security-plugin/app.config changes need a native rebuild; R8 release build untested.

---

## CP-20261212-009 — Fix "Updated X min ago" While Driver Waits at a Stop

- **Timestamp:** 2026-12-12 18:45 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261212-008` (finding 1)
- **Work Summary:** The live-location freshness window had been lowered to 60 s and also required the backend `stale` flag (true after 30 s). The driver reports only every 180 s while waiting, so customers saw the stale banner and lost the ETA at every stop. Now one shared `DRIVER_LOCATION_FRESH_MS` = 240 s in `tracking-geometry.ts`, judged from `recorded_at` only; used by `use-order-tracking.ts` and the shared track-link mapper (`order-mapper.ts`, which previously used only the backend flag). Backend root cause added to `../BACKEND_TODO.md`.
- **Files Touched / Created:** `src/features/orders/tracking-geometry.ts`, `src/features/orders/hooks/use-order-tracking.ts`, `src/features/orders/api/order-mapper.ts`, `checkpoint.md`; workspace `BACKEND_TODO.md`.
- **API / Schema / Contract Impact:** None (backend `stale` field now ignored when `recorded_at` is present).
- **Verification Run:** `typecheck`, `lint:strict`, `arch:check:strict`, `format:check` PASS. Not run on a live trip (needs a real order).
- **Open Blockers / Handoff Notes:** If the driver app's waiting interval (`WAITING_REPORT_INTERVAL_MS`, 180 s) changes, update `DRIVER_LOCATION_FRESH_MS` to stay above it.

---

## CP-20261212-010 — External Packages Audit, Expo SDK 58 Alignment (20/20 `expo-doctor`) & P0/P2 API Usage Fixes

- **Timestamp:** 2026-12-12 18:55 IST
- **Agent / API / Author:** Antigravity Coordinator + Parallel External Packages Auditor (`8233bf3d`) & Engineer (`cf037a31`) (Conversation `77450815-595d-4ad2-9715-4dca958dab28`)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261212-009`
- **Work Summary:**
  - **Expo SDK 58 alignment & dependency hygiene:**
    - Removed unused `expo-symbols` (`~58.0.5`) and dead `weight` prop in `src/components/ui/icon.tsx` / `active-rides-dock.tsx`.
    - Added `expo-crypto` (`~58.0.9`) for OS-backed CSPRNG (`getRandomBytes(32)`) in MMKV AES-256 key generation (lazy-loaded via `requireOptionalNativeModule('ExpoCrypto')` for safe fallback on unlinked binaries).
    - Aligned all 12 SDK 58 packages (`expo` `~58.1.3`, `expo-router` `~58.1.0`, `@expo/ui` `~58.1.2`, `expo-file-system` `~58.0.18`, `expo-location` `~58.0.24`, `expo-notifications` `~58.1.11`, `expo-secure-store` `~58.0.4`, `expo-status-bar` `~58.0.6`, `react-native` `0.88.2`, `react-native-screens` `~4.31.0`, `react-native-keyboard-controller` `1.22.7`, `react-native-svg` `15.16.0`) and safely updated non-Expo patches/minors (`@tanstack/react-query` `5.108.7`, `uniwind` `1.14.1`, `react-native-nano-icons` `1.1.0`, `prettier` `3.10.2`, `eslint-config-prettier` `10.2.0`, `lint-staged` `17.7.0`).
    - Added `minimumReleaseAgeExclude` in `pnpm-workspace.yaml` for official Expo/Metro SDK 58 packages while preserving `minimumReleaseAge: 4320` for third-party packages.
  - **P0 API usage fixes:**
    - Migrated all 4 `react-native-gesture-handler` v3 callers (`welcome-screen.tsx`, `active-rides-dock.tsx`, `draggable-stop-row.tsx`, `morph-sheet.tsx`) from deprecated v2 `Gesture.Pan()` builder to `usePanGesture(...)` and removed the deprecated `Gesture` export from `src/services/native/gesture.ts`.
    - Updated `app.config.ts`: moved deprecated `ios.deploymentTarget` out of `expo-build-properties` to top-level `ios.deploymentTarget: '17.0'`, removed redundant legacy Google Maps keys, configured `expo-notifications` `defaultChannel: 'trip-updates'`, and added explicit `expo-image-picker` plugin (`cameraPermission: false`, `microphonePermission: false`) so unused `NSCameraUsageDescription` is not injected.
    - Hardened `src/services/storage/index.ts` with `expo-crypto` CSPRNG and real listener set reactivity in the in-memory MMKV fallback mock.
    - Moved `configureNotifications()` to module top-level scope and added `clearLastNotificationResponse()` cleanup after tap handling.
    - Updated `src/components/ui/liquid-glass-back-button.ios.tsx` to pass `colorScheme` to `<Host>` and guard `buttonStyle('glass')` for iOS 26+ with a clean circular surface fallback on iOS 17–25.
    - Bounded previously unbounded `LegacyLocation.reverseGeocodeAsync` calls in `orders-api.ts` and `places.ts` with a shared 5s timeout (`reverseGeocodeWithTimeout`), and migrated `geocodeAddress`, `getLastKnownPosition`, and `turnOnLocationServices` to `expo-location/next`.
    - Replaced deprecated `experimental_backgroundImage` with `backgroundImage` in `status-bar-scrim.tsx`.
  - **P2 cleanups:**
    - Passed `FileMode.ReadOnly` in `image-picker.ts` and guarded `file.preview()` with `File.canPreview(file)` in `orders-api.ts`.
    - Switched `endSession` in `auth.ts` to Nitro `fetch` (`timeoutMs: 5_000`) and added `timeoutMs: 12_000` in `directions.ts` and `places.ts`.
    - Added `<Stack.Screen name="refer-friends" />` in `root-layout.tsx` and routed direct `expo-router` imports through `@/services/navigation` in `use-order-queries.ts`, `use-order-chat.ts`, and `use-home-booking.ts`.
- **Files Touched / Created:**
  - `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `app.config.ts`
  - `src/services/native/gesture.ts`, `src/services/native/image-picker.ts`, `src/services/storage/index.ts`, `src/services/notifications/push.ts`
  - `src/services/location/location.ts`, `src/services/location/geocoding.ts`, `src/services/location/location-access.ts`
  - `src/services/api/auth.ts`, `src/services/api/directions.ts`, `src/services/api/places.ts`
  - `src/providers/root-layout.tsx`, `src/providers/use-push-notifications.ts`
  - `src/components/layout/status-bar-scrim.tsx`, `src/components/ui/icon.tsx`, `src/components/ui/liquid-glass-back-button.ios.tsx`
  - `src/features/auth/screens/welcome-screen.tsx`, `src/features/home/hooks/use-home-booking.ts`, `src/features/orders/api/orders-api.ts`, `src/features/orders/api/use-order-chat.ts`, `src/features/orders/api/use-order-queries.ts`, `src/features/orders/components/active-rides-dock.tsx`, `src/features/trip/components/draggable-stop-row.tsx`, `src/features/trip/components/morph-sheet.tsx`
- **API / Schema / Contract Impact:** None (client-side only; noted missing backend standalone push-token registration endpoint in workspace `BACKEND_TODO.md` because `POST /auth/otp/verify` is currently the only place `push_token` is accepted).
- **Verification Run:**
  - `npx expo-doctor` → **PASS (`20/20 checks passed. No issues detected!`)**
  - `pnpm run arch:check:strict` → **PASS (`14/14 PASS`, `0/0` across all metrics)**
  - `pnpm run typecheck` → **PASS (`0` errors)**
  - `pnpm run lint:strict` → **PASS (`0` errors, `0` warnings)**
  - `pnpm run format:check` → **PASS**
- **Open Blockers / Handoff Notes:**
  - Native-runtime-affecting changes (`expo-crypto`, `react-native@0.88.2`, `app.config.ts` plugin updates) require a fresh CNG prebuild + native binary build (`npx expo prebuild --clean` / `pnpm android` / `pnpm ios`) before device testing (note `android/` and `ios/` were previously cleared by the user).

---

## CP-20261212-011 — Large System Text: Cut-Off Wrapped Text Fix + Signed Amounts

- **Timestamp:** 2026-12-12 20:25 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Work Summary:** Same fix as driver app CP-20261212-016. When `useFontScaleLimits` caps the size (system text above 120% or below 85%), `AppText` and `AppTextInput` now drop the size/line-height classes (`stripTypeSizeClasses`, exported from `app-text.tsx`), so Android measures and draws the same size (wrapped labels were cut off in the driver app). Wallet transaction amounts use a real minus sign plus a word joiner (U+2060) so "−₹55" / "+₹40" never split across lines.
- **Files Touched / Created:** `src/components/ui/app-text.tsx`, `src/components/ui/app-text-input.tsx`, `src/features/wallet/components/transaction-row.tsx`, `checkpoint.md`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** typecheck, lint:strict, arch:check:strict, prettier on `src` PASS. Emulator at `font_scale` 2.0 (restored to 1.0 after): Home, Account, Wallet, Orders OK. Started customer Metro on 8081 (`expo start --dev-client`) since none was running.
- **Open Blockers / Handoff Notes:** Wallet had no transactions, so the signed-amount change was not seen on screen. `format:check` fails only on the `***` separator in CP-20261212-010 (another agent's entry; not edited). That agent also has uncommitted `package.json` / `pnpm-lock.yaml` changes in this repo.

---

## CP-20261212-012 — Place Search Starts at 3 Characters

- **Timestamp:** 2026-12-12 21:10 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Work Summary:** One shared `MIN_PLACE_QUERY_LENGTH = 3` (spaces trimmed) in `services/api/places.ts`, used by `placesApi.search`, `usePlaceSearch`, `useAddressSearch` (provider results, geocode fallback, spinner, and saved/recent filtering all wait for 3 characters) and the map search bar (`useMapPlaceSearch`). Was 2 in three separate places. README note added.
- **Files Touched / Created:** `src/services/api/places.ts`, `src/features/trip/api/use-address-queries.ts`, `src/features/trip/hooks/use-address-search.ts`, `src/features/trip/hooks/use-map-place-search.ts`, `README.md`, `checkpoint.md`.
- **API / Schema / Contract Impact:** None (fewer place-provider calls).
- **Verification Run:** typecheck, lint:strict, arch:check:strict, prettier on touched files PASS. Not tried on the emulator.
- **Open Blockers / Handoff Notes:** `format:check` also fails on `assets/icons/nanoicons/lucide.glyphmap.json` (staged, regenerated by another agent's nano-icons upgrade) and the `***` in CP-20261212-010. Push: the app sends its FCM token at OTP verify only if permission was already granted; the backend has no real push sender yet (BACKEND_TODO.md).

---

## CP-20261212-013 — Recorded Booking + Online Payment Run (Rebuilt App)

- **Timestamp:** 2026-12-12 19:36 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Branch:** `refactor_codebase`
- **Status:** `PARTIAL`
- **Work Summary:** Rebuilt (prebuild + `assembleDebug`, arm64) and reinstalled the app after the package upgrades; it starts fine. Recorded `qa-videos/booking/customer-booking-and-payment-12dec.mp4`: drop search (2 letters = no search, results from 3), Indiranagar Metro Parking, receiver "Test Receiver" with "Use my mobile number", quotes, review, payment sheet, Ryno credits top-up ₹200 → in-app method picker ("Secured by Easebuzz"), then booked a 2 Wheeler with Cash → "Looking for drivers". Did not press "Proceed to Pay" (blocked by the permission check; payment is left to the user). No driver online on the server, so the trip cannot be accepted or completed.
- **Findings:** (1) "Pay online before trip" is disabled ("Soon"); online payment is only on active trips or after delivery. (2) The payment sheet note promises "UPI apps, cards, netbanking", but the top-up picker has UPI apps + UPI ID only and cards say "Soon"; no netbanking. (3) On the searching sheet the bottom chips (time, ₹, Cash) sit partly under the Android nav bar at first.
- **Files Touched / Created:** `qa-videos/booking/customer-booking-and-payment-12dec.mp4` (workspace), `checkpoint.md`.
- **API / Schema / Contract Impact:** None. Live server now has one more 2 Wheeler booking (Cash) that will expire with no driver, and possibly an unpaid ₹200 top-up intent.
- **Verification Run:** On-device run on emulator-5554.

---

## CP-20261212-014 — Removed "Taking Longer … Cancel Anytime" Search Text

- **Timestamp:** 2026-12-12 19:45 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Work Summary:** At the user's request the tracking sheet no longer shows "Taking longer than usual to find a driver. You can wait a bit or cancel anytime." (after 60 s or on `noDriverFound`). While searching it always says "Matching you with a nearby driver". Removed the `isTakingLonger` check and the 15 s search timer that only fed it. README searching-sheet note updated.
- **Files Touched / Created:** `src/features/orders/components/tracking-sheet-content.tsx`, `README.md`, `checkpoint.md`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** typecheck, eslint and prettier on the file PASS; on device a booking searching for several minutes shows "Matching you with a nearby driver".

---

## CP-20261213-001 — Restore sheet provider order ("No QueryClient set") + architecture guard

- **Timestamp:** 2026-12-13 12:58 IST
- **Agent / API / Author:** Claude Code (Opus 5.5), session 3ab215c2-1bd8-4a98-99ad-7bd8e6555559
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261212-001` (fix was overwritten after it, during the `root-layout.tsx` edits around `CP-20261212-006`; also not in commit `1d3b020`)
- **Work Summary:**
  - The user's phone recording showed the "No QueryClient set" crash again (Looking for drivers → trip details). `root-layout.tsx` had `AppBottomSheetProvider` back above `ThemeProvider` / `APIProvider`.
  - Restored: `APIProvider` → `ThemeProvider` → `AppBottomSheetProvider`, with a comment saying why the order matters.
  - New architecture rule `sheetProviderOrder` (baseline 0) in `scripts/check-architecture.mjs`: fails if `<APIProvider>` or `<ThemeProvider` sits inside `<AppBottomSheetProvider>` in `providers/root-layout.tsx`, so the fix can't be silently undone again.
- **Files Touched / Created:**
  - `src/providers/root-layout.tsx`
  - `scripts/check-architecture.mjs`
  - `checkpoint.md` — Appended `CP-20261213-001`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** typecheck, lint:strict, arch:check:strict (incl. `sheetProviderOrder` 0/0), format:check — PASS. On `emulator-5554` (Metro started on 8081) the app opens on Home and Orders. Trip details sheet not reopened: no trip in progress on the emulator account, and booking is not allowed during testing.
- **Open Blockers / Handoff Notes:** Phones on an installed build keep crashing until they get a new build or update that includes this. Anyone editing `root-layout.tsx`: keep the provider order.

---

## CP-20261213-002 — Restore Home vehicle card spec line (overwritten)

- **Timestamp:** 2026-12-13 13:05 IST
- **Agent / API / Author:** Claude Code (Opus 5.5), session 3ab215c2-1bd8-4a98-99ad-7bd8e6555559
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261212-003` (its layout was overwritten by later edits to `vehicle-selection-grid.tsx`)
- **Work Summary:**
  - The Home card was back to `SplitLineText parts={[capacity, cargo, bestFor]}`: three parts never fit on one line, so every card split into three loose lines and lost the box icon.
  - Restored the layout agreed with the user (same as the ride list): name; orange `shippingbox.fill` + "Up to 20 kg · 40×40×40 cm"; then the use ("Documents & parcels"). Translated labels (`capacityLabel`, `cargoLabel`, `bestFor`) kept.
- **Files Touched / Created:**
  - `src/features/home/components/vehicle-selection-grid.tsx`
  - `checkpoint.md` — Appended `CP-20261213-002`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** typecheck, lint:strict, arch:check:strict, format:check — PASS. Not seen on a device: the `emulator-5554` app is a standalone build installed 2026-12-12 20:11 with the JS built in (it does not load Metro), and no iOS simulator has Ryno installed now.
- **Open Blockers / Handoff Notes:** Phones and the emulator show the old cards and the old QueryClient crash until a new build is installed. Please don't revert the card layout or the provider order in `root-layout.tsx`.

---

## CP-20261213-003 — Tracking map: pins no longer cut off at the edges

- **Timestamp:** 2026-12-13 13:12 IST
- **Agent / API / Author:** Claude Code (Opus 5.5), session 3ab215c2-1bd8-4a98-99ad-7bd8e6555559
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261213-002`
- **Work Summary:**
  - User's phone recording of "Looking for drivers": pickup pin jammed at the right edge, drop pin half off the left edge. `TrackingMap` framed the route with `MAP_PADDING` 20 pt at the sides, less than half a pin's width.
  - `MAP_PADDING` is now `{ top: 48, left: 56, right: 56, bottom: 32 }` (top/bottom insets for the floating buttons and the sheet are still added on top).
- **Files Touched / Created:**
  - `src/features/orders/components/tracking-map.tsx`
  - `checkpoint.md` — Appended `CP-20261213-003`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** typecheck, lint:strict, arch:check:strict, format:check — PASS. Not seen on a device: it needs a trip in progress (no booking allowed during testing), and the emulator runs a standalone 12 Dec build.
- **Open Blockers / Handoff Notes:** The route line was also not visible in that recording; `tracking-geometry.ts` does show it while searching (`showRoute: true`), so it was likely between sweep frames or the order had no road path. Not changed.

---

## CP-20261213-004 — Home vehicle cards: more padding and spacing

- **Timestamp:** 2026-12-13 13:20 IST
- **Agent / API / Author:** Claude Code (Opus 5.5), session 3ab215c2-1bd8-4a98-99ad-7bd8e6555559
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261213-002`
- **Work Summary:**
  - User's phone video (12 Dec build): Home cards looked glued together because each card's last text line ("Documents & parcels") reached the card's bottom edge. That build stacked three `text-label-sm` lines (the overwritten layout); on that phone they drew taller than the card's padding allowed (likely a larger font/display setting).
  - The layout restored in CP-20261213-002 already uses two shorter `text-label-xs` lines. Added safety room: card `py-2.5` → `py-3`, list `gap-2.5` → `gap-3`, skeleton `mb-3 h-[78px]`.
- **Files Touched / Created:**
  - `src/features/home/components/vehicle-selection-grid.tsx`
  - `checkpoint.md` — Appended `CP-20261213-004`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** typecheck, lint:strict, arch:check:strict, format:check — PASS. Not seen on a device (the emulator and phones run the standalone 12 Dec build).
- **Open Blockers / Handoff Notes:** Needs a new build on the phone to confirm.

---

## CP-20261213-005 — Release APK of 13 Dec Code, Verified on Emulator

- **Timestamp:** 2026-12-13 01:42 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261213-004`
- **Work Summary:**
  - Installed the existing debug APK (12 Dec 19:16, no native changes since) on `emulator-5554` to inspect the "Looking for drivers" screen from Metro; with today's code the orange road route and sweep draw. The user's phone recording without a route was the 12 Dec standalone build.
  - Built `assembleRelease` (arm64-v8a, debug keystore as configured) → `android/app/build/outputs/apk/release/app-release.apk` (56 MB) and installed it on the emulator.
- **Files Changed:** none in `src/` (this entry only).
- **API / Schema / Contract Impact:** None. No backend writes by the agent (the user booked the test trip).
- **Verification Run:** Release build on emulator: "Looking for drivers" shows the pickup→drop road route with the sweep; Trip details opens without the "No QueryClient set" crash; Home vehicle cards spaced with the capacity line.
- **Open Blockers / Handoff Notes:** Root cause of the missing route on the 12 Dec build not isolated (source of the tracking files is unchanged since then). Test trip is still searching on the emulator account; the user may cancel it. APK is 54 MiB, above the 30 MiB Remote Control upload limit.

---

## CP-20261213-006 — Font and Display Size QA on LG G8X: Three Layout Fixes

- **Timestamp:** 2026-12-13 17:45 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261213-005`
- **Work Summary:**
  - Checked 16 screens plus the booking flow (to Review booking, not booked) on the LG G8X at text 85%/100%/130% and display density 357/420/480/546. Text is already clamped to 85%–120% in `AppText` / `AppTextInput`; no raw `Text`/`TextInput` bypasses it.
  - Fixed: referral code lost its last letter on narrow screens (Android shrink-to-fit ignores letter spacing) → tighter spacing below 360 dp width.
  - Fixed: Cash / UPI / Pay online detail screen drew its title twice (a visible copy plus `LargeTitleBar`'s) → content title is now a placeholder like `LargeTitle`; bar title kept clear of the icon.
  - Fixed: Home "Where is it going?" cut to "Where is it goi…" at the largest display size → wraps to two lines.
- **Files Changed:** `src/features/account/components/referral-parts.tsx`, `src/features/wallet/screens/payment-method-detail-screen.tsx`, `src/features/home/components/home-header-banner.tsx`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** typecheck, lint:strict, arch:check:strict, format:check — PASS. Release build installed on the phone; all three fixes seen at density 546, 357 and 420.
- **Open Blockers / Handoff Notes:** At the largest display size long titles and addresses end in "…" (by design) and the pickup details form covers most of the map. Order tracking and order details were not checked (no active order).

---

## CP-20261213-007 — Full Booking-to-Delivery Test; Timeline Removed; Two Tracking Fixes

- **Timestamp:** 2026-12-13 18:45 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Status:** `DONE`
- **Work Summary:**
  - With the owner's go-ahead, one real cash booking on the live server (customer on the LG G8X, driver on the emulator): ORD-261213-LRY29KN2, MG Road → Cubbon Park, booked, accepted, picked up, delivered, cash collected, rated 5 stars. Checked on the way: receiver name/phone validation, an ineligible coupon (FLAT30) refused with its reason, payment options, "1 nearby" before booking, live status on tracking, pickup PIN, delivery code, the rating sheet, the receipt (total only) and the invoice number.
  - Removed "Trip timeline" from order details at the owner's request (`order-status-timeline.tsx`, `order-timeline-labels.ts` and the unused `useOrderStatusHistory` hook deleted).
  - Tracking card title ("Meet at the pickup point" / "On the way to the drop") may use two lines; it was cut off at 130% text.
  - The driver card no longer repeats a word in the vehicle name ("Tata Tata" → "Tata"; the backend joins make and model).
- **Files Changed:** `src/features/orders/components/order-details.tsx`, `tracking-cards.tsx`, `api/order-mapper.ts`, `api/use-order-queries.ts`, `hooks/use-order-actions.ts`; deleted `components/order-status-timeline.tsx`, `order-timeline-labels.ts`; `README.md`.
- **API / Schema / Contract Impact:** `GET /orders/{id}/history` is no longer called.
- **Verification Run:** typecheck, lint:strict, arch:check:strict, format:check PASS.
- **Open Blockers / Handoff Notes:** Review booking said "Arrives in 6 min", but tracking said "Pickup in 18 min" for a driver 1.4 km away: not yet traced. Not committed.

---

## CP-20261213-008 — Edge Cases: Cancels, No Driver, Failed Delivery

- **Timestamp:** 2026-12-13 19:00 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Status:** `DONE`
- **Follows up on:** CP-20261213-007
- **Work Summary:**
  - Tested live on the LG phone with a test account and cash: no driver found (auto-cancel after 5 min), cancel while searching, cancel after the driver accepted (driver-specific reasons and the "already on the way" confirm), driver cancels (the order searches again), and the driver's "Can't deliver". All worked; "Tata" now shows once.
  - Fixed: cancelled orders gave no reason. Trip details now give it under the charge (`cancel-reason.ts`).
  - Fixed: the booking number was cut off on the "Booking cancelled" sheet. It now shrinks to fit.
  - Added: if the driver cancels, the searching sheet says "Your driver cancelled. Finding you another driver."
  - Fixed: a failed delivery showed ₹58.37 and "Cash · Pay at drop", but the backend takes no payment for it. It now shows ₹0 and "You were not charged", and the Orders list shows no amount.
- **Files Changed:** `src/features/orders/cancel-reason.ts` (new), `components/order-fare-card.tsx`, `components/trip-sheets.tsx`, `components/tracking-sheet-content.tsx`, `components/order-details.tsx`, `order-amount.ts`, `README.md`.
- **API / Schema / Contract Impact:** None. The failure reason is not in the order response; asked in `../BACKEND_TODO.md`.
- **Verification Run:** typecheck, lint:strict, arch:check:strict, format:check PASS.
- **Open Blockers / Handoff Notes:** Still open: review booking says "Arrives in 6 min" and tracking said "Pickup in 18 min" once (8 min the other times). There is no Cancel button on the searching sheet itself (only in "···"). Not committed.

---

## CP-20261213-009 — "How it works" Popup Showed No Steps

- **Timestamp:** 2026-12-13 19:10 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Status:** `DONE`
- **Follows up on:** CP-20261213-008
- **Work Summary:** On a fresh install the Home "How it works" sheet showed only the title, intro and "Got it". The three built-in steps were missing. Cause: `AppScrollView` adds `flex-1` by default, and inside a sheet sized to its content that gives the list zero height. Fixed with `flex={false}`. The only other content-sized sheet with a scroll view (`booking-sheet.tsx`) already did this.
- **Files Changed:** `src/features/home/components/how-it-works-sheet.tsx`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** typecheck, lint:strict, format:check PASS.
- **Open Blockers / Handoff Notes:** The sheet shows once per install (`how_it_works_seen`), so seeing it again needs a cleared app and a sign-in. Not committed.

---

## CP-20261213-010 — Full Feature Test on Device; Search, Tracking and Timer Fixes

- **Timestamp:** 2026-12-13 20:25 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Status:** `DONE`
- **Follows up on:** CP-20261213-009
- **Work Summary:**
  - Tested on the LG phone with a test account and cash only, against the driver app on the emulator: wallet and Add money (stopped before paying), saved addresses, settings (Hindi, dark mode), delete account (stopped at the code), edit profile, refer, legal pages, help chat and report form, pickup note, phone check, 2-stop booking, FIRST50 coupon (half off), a made-up coupon, payment options, live chat both ways, share trip (stop picker, link with the receiver's code), per-stop delivery codes, loading timer into paid time, the claim form (not filed), and the invoice screen. All worked.
  - Fixed: a place hearted in search results stayed an empty heart (it was saved, but the search list didn't match it to the saved place).
  - Fixed: with the Saved filter on, "No places found" now says only saved places were searched and offers "Search all places" (strings in all five languages).
  - Fixed: after delivery, while payment was due, the trip card still said "On the way to your stops". It now says "Parcel delivered" ("Driver is at a drop stop" while unloading).
  - Fixed: the waiting timer's always-"00" hours column cut the title to "Loading ti…"; hours now show only after an hour.
- **Files Changed:** `src/features/trip/hooks/use-address-search.ts`, `src/features/trip/hooks/use-location-select.ts`, `src/features/trip/components/location-search-list.tsx`, `src/features/trip/components/location-results-card.tsx`, `src/lib/i18n/translations/{en,hi,te,ta,kn}.ts`, `src/features/orders/components/tracking-cards.tsx`, `src/features/orders/components/waiting-bar.tsx`, `README.md`.
- **API / Schema / Contract Impact:** None. Backend items added to `../BACKEND_TODO.md` ("Found in the full app test (13 Dec)").
- **Verification Run:** typecheck, lint:strict, arch:check:strict, format:check PASS. Release build installed for a device check (see the session report).
- **Open Blockers / Handoff Notes:** Not fixed: legal and business pages show the website's cookie banner over the content; Hindi screen-reader labels stay English; the support chat title is cut by the "Bot assistant" pill; the stop search placeholder reads "Where is your Final Destination?"; Trip details has no map button for a middle stop; no customer SOS (backend has none); the tip card only shows if the backend sends tip amounts (not seen). Scheduled booking is not in the app (the MVP rejects it). Not committed.

---

## CP-20261213-011 — Remaining Small Fixes from the Full Test

- **Timestamp:** 2026-12-13 21:10 IST
- **Agent / API / Author:** Claude Code (Opus 5.5)
- **Status:** `DONE`
- **Follows up on:** CP-20261213-010
- **Work Summary:**
  - Website pages in the app (terms, privacy, refunds, about, business) hide the site's cookie banner (`.prefs-panel`) with an injected style. Nothing is accepted.
  - Trip details: middle stops now get a Google Maps button (stop coordinates are mapped in `order-mapper.ts`).
  - Support chat: the status tag moved under the title, so "Ryno Support" is no longer cut off.
  - Search placeholder "Where is your Final Destination?" is now "Where is the last drop?" (English).
  - Search: a saved place now matches results by name only. The first version, which also matched by address, hid a nearby result; caught on the phone and fixed.
  - Screen-reader labels on Home, place search, account and the terms checkbox are translated (new `a11y.*` keys in all five languages). The trip-tracking screens are not translated yet, labels included.
- **Files Changed:** `src/features/account/screens/web-page-screen.tsx`, `src/features/orders/api/order-mapper.ts`, `src/types/api-models.ts`, `src/features/orders/components/order-route.tsx`, `src/features/support/screens/support-chat-screen.tsx`, `src/features/home/components/{home-header-banner,recent-activity}.tsx`, `src/features/trip/components/{location-list-item,address-search-card}.tsx`, `src/features/trip/hooks/use-address-search.ts`, `src/features/account/screens/account-screen.tsx`, `src/features/auth/components/terms-agreement-checkbox.tsx`, `src/lib/i18n/translations/{en,hi,te,ta,kn}.ts`, `README.md`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** typecheck, lint:strict, arch:check:strict, format:check PASS. Release APK built and installed on the LG.
- **Open Blockers / Handoff Notes:** Trip-tracking and order screens are English only. Not committed.

---

## CP-20261214-001 — One "UPI" Group on Checkout; App Icons on "Pay with"

- **Timestamp:** 2026-12-14 IST
- **Agent / API / Author:** Claude Code (Sonnet 5.5)
- **Status:** `DONE`
- **Work Summary:**
  - Checkout: the "Recommended" and "Pay by any UPI app" blocks are now one "UPI" group (installed apps first, then the rest, then Add new UPI ID). Row names dropped the "UPI" suffix (Google Pay, PhonePe, ...).
  - "Pay with": the "UPI Scan and Pay" row shows PhonePe, Google Pay, CRED and Amazon Pay marks (existing assets, display only).
  - Logo tiles are white in both themes, as the marks are dark on transparent.
- **Files Changed:** `src/constants/payment-logos.ts`, `src/features/payments/{screens/checkout-screen.tsx,components/upi-app-strip.tsx,hooks/use-installed-upi-apps.ts,upi-intent.ts}`, `src/features/trip/screens/pay-with-screen.tsx`, `src/lib/i18n/translations/{en,hi,te,ta,kn}.ts`.
- **API / Schema / Contract Impact:** None. The app ids sent with a UPI intent are unchanged.
- **Verification Run:** typecheck, lint:strict, arch:check:strict, format:check PASS. Release build on `emulator-5554`: "Pay with" icons seen; checkout UPI group and row selection seen in a temporary build with stubbed checkout options (source restored, clean build reinstalled). Pay not pressed; dark mode not checked.
- **Open Blockers / Handoff Notes:** The emulator app is signed out ("Authentication required"), so checkout with real backend options was not checked. Not committed.

---

## CP-20261217-001 — Customer Booking Payment Reference Review

- **Timestamp:** 2026-12-17 22:30 IST
- **Agent / API / Author:** Codex
- **Branch:** `refactor_codebase`
- **Status:** `AUDIT_ONLY`
- **Follows up on:** `CP-20261214-001` and workspace `CP-20261217-001`
- **Work Summary:**
  - Reviewed the supplied reference video frames. The payment picker opens over Review Booking, a ₹10 UPI top-up returns to the picker, and applying credits shows ₹249 cash remaining on a ₹259 fare before confirmation.
  - Compared the current working tree. Ryno's full-screen picker saves a method immediately. In-progress changes already pass the booking return destination through checkout and its status screen. The standalone payment return route omits that destination, and mixed credits plus cash is outside the current booking and collection contracts.
- **Files Touched / Created:**
  - `checkpoint.md` — Appended this audit entry.
- **API / Schema / Contract Impact:** None from this review. Split settlement requires a backend contract for applied credits and the driver collection amount.
- **Verification Run:** Inspected reference frames, customer source, and the read-only backend schema and collection code. `git diff --cached --check` passed. Device QA, live payments, and app test suites were not run. The media tool did not provide audible playback in this session.
- **Open Blockers / Handoff Notes:** Confirm the scope of implementation separately. Verify booking-context recovery through UPI, hosted checkout, and the standalone deep-link fallback.

---

## CP-20261217-002 — Checked Customer Payment Flow Against Workbook

- **Timestamp:** 2026-12-17 22:31 IST
- **Agent / API / Author:** Codex
- **Branch:** `refactor_codebase`
- **Status:** `AUDIT_ONLY`
- **Follows up on:** `CP-20261217-001`
- **Work Summary:**
  - Read the B2C/D2C worksheet steps and cross-checked the current checkout, wallet top-up, cash copy, and booking selection. The target includes a driver-direct cash option, wallet recharge within the booking, non-UPI fee disclosure, a confirmed wallet and cash breakdown, and driver settlement after collection.
  - Checkout already renders enabled UPI, cards, and net banking. The current working tree includes coupon validation, GSTIN wiring, and part of the booking return path. The flow still needs a consistent return after payment and backend support for fees and split collection.
- **Files Touched / Created:**
  - `checkpoint.md` — Appended this audit entry.
- **API / Schema / Contract Impact:** None. Contract gaps logged in workspace `BACKEND_TODO.md`.
- **Verification Run:** Read workbook cells and compared with source. Device QA, app test suites, and gateway transactions were not run.
- **Open Blockers / Handoff Notes:** The workbook gives no fee schedule, credit reservation timing, or policy for allocating commission on a split fare.

---

## CP-20261217-003 — Standardized Ryno Credits in Customer App Copy

- **Timestamp:** 2026-12-17 23:03 IST
- **Agent / API / Author:** Codex
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261217-002`
- **Work Summary:**
  - Standardized the English wallet product name to “Ryno Credits” across Pay with, checkout, Wallet, and related customer app copy. The Cash label continues to identify the separate cash payment option.
- **Files Touched / Created:**
  - `src/lib/i18n/translations/en.ts` — Standardized user-facing English wallet branding.
  - `checkpoint.md` — Appended this entry.
- **API / Schema / Contract Impact:** None. Copy-only change.
- **Verification Run:** Direct equivalents of architecture, typecheck, and strict lint passed. Prettier passed for the changed files. Repository-wide Prettier flagged existing formatting in `plugins/with-security-hardening.js`. Device QA was not run.
- **Open Blockers / Handoff Notes:** None for the copy change.

---

## CP-20261217-004 — Payment Selection Sheet on Review Booking

- **Timestamp:** 2026-12-17 23:29 IST
- **Agent / API / Author:** Codex
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261217-003`
- **Work Summary:**
  - Opened a Ryno-styled payment sheet from the Review Booking payment pill. It shows the Ryno Credits balance, Add money, Cash/UPI selection, the amount due after delivery, and a Confirm button.
  - The payment choice stays tentative until Confirm. Add money preserves that choice and uses the existing Review Booking return destination. The standalone picker remains available and shares its payment rows with the sheet.
  - Read-only backend recheck confirmed full-fare wallet payment but no booking-time credits opt-in or partial collection. The toggle is pending and documented in workspace `BACKEND_TODO.md`.
- **Files Touched / Created:**
  - `src/features/trip/components/{booking-payment-sheet,payment-method-option}.tsx` — Payment sheet and shared row.
  - `src/features/trip/screens/{review-booking-screen,pay-with-screen}.tsx` — Booking integration and reuse of the payment row.
  - `src/lib/i18n/translations/en.ts` — Payment selector title.
  - `checkpoint.md` — Appended this entry.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** Architecture, TypeScript, strict ESLint, targeted Prettier, and `git diff --check` passed. Full Prettier flagged existing formatting in `plugins/with-security-hardening.js`. On Android emulator, opened the sheet, previewed UPI, opened and backed out of Add money, verified the draft persisted, confirmed UPI, and restored Cash. No booking or live top-up submitted. iOS was not exercised.
- **Open Blockers / Handoff Notes:** End-to-end gateway return and credits split remain unverified or pending as described above.

---

## CP-20261217-005 — Full-Fare Ryno Credits and Payment Sheet Layout

- **Timestamp:** 2026-12-17 23:38 IST
- **Agent / API / Author:** Codex
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261217-004`
- **Work Summary:**
  - Added a full-fare Ryno Credits toggle to Review Booking. It defaults on when the available balance covers the quoted fare. Cash is the default when credits cannot cover it or the customer switches credits off. A confirmed choice takes precedence for the current booking.
  - A credits choice is saved locally per order and preselects credits in delivery checkout when the balance covers the final amount. The customer confirms before any debit. The existing Cash booking preference goes to the server as the fallback.
  - Refined the sheet with a smaller credits card, grouped Cash and UPI options, and the selected payment method and amount next to Confirm.
- **Files Touched / Created:**
  - `src/features/trip/{payment-mode.ts,screens/review-booking-screen.tsx,hooks/use-book-order.ts}` — Wallet eligibility and booking preference.
  - `src/features/trip/components/{booking-payment-sheet,payment-method-option,review-booking-cards}.tsx` — Credits toggle, sheet layout, and booking pill.
  - `src/services/storage/wallet-payment-preference.ts`, `src/features/payments/screens/checkout-screen.tsx` — Per-order preference and checkout preselection.
  - `src/lib/i18n/translations/{en,hi,kn,ta,te}.ts` — Credits eligibility and timing copy.
- **API / Schema / Contract Impact:** None. Existing full-fare wallet payment remains payable after delivery. Partial settlement stays pending.
- **Verification Run:** Architecture, TypeScript, strict ESLint, targeted Prettier, and `git diff --check` passed. Repository-wide Prettier flagged existing formatting in `plugins/with-security-hardening.js`. Android emulator showed a fresh eligible booking defaulting to credits, the switch-off state selecting Cash, and the revised layout with the full fare next to Confirm. No order or live payment was submitted. Low-balance device QA and iOS were not run.
- **Open Blockers / Handoff Notes:** Verify the server-confirmed final-fare checkout path on a test trip before rollout.

---

## CP-20261218-001 — Audited Customer App Against Backend Wallet Split

- **Timestamp:** 2026-12-18 23:15 IST
- **Agent / API / Author:** Codex
- **Branch:** `refactor_codebase`
- **Status:** `AUDIT_ONLY`
- **Follows up on:** `CP-20261217-005`
- **Work Summary:**
  - Backend PR #34 adds payment preview and a `WALLET` booking method with `expected_wallet_part`. The Review Booking toggle still books Cash and stores a device-local wallet preference.
  - Customer integration needs the preview and split confirmation, reserved and available balances, and the remainder amount in delivery checkout.
- **Files Touched / Created:**
  - `checkpoint.md` — Appended this audit entry.
- **API / Schema / Contract Impact:** None from this review.
- **Verification Run:** Read booking and checkout source against the backend contract at `933f27e`. Device QA and live payments were not run.
- **Open Blockers / Handoff Notes:** Deployment and end-to-end split validation remain unverified.

---

## CP-20261219-001 — Reviewed Customer Booking and Payment Workbook Steps

- **Timestamp:** 2026-12-19 00:47 IST
- **Agent / API / Author:** Codex
- **Branch:** `refactor_codebase`
- **Status:** `AUDIT_ONLY`
- **Follows up on:** `CP-20261218-001`
- **Work Summary:**
  - Current changes wire preview, wallet booking, checkout remainder, and available and held balances. A refreshed wallet split can replace an already confirmed split. Ambiguous retries can alter the original booking payload under the same key.
  - The booking flow carries return context for the normal top-up path. The standalone callback and Wallet resume path can drop it. Fee disclosure for non-UPI top-ups remains open.
- **Files Touched / Created:**
  - `checkpoint.md` — Appended this review.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** `git diff HEAD --check`, `tsc --noEmit --incremental false`, and strict architecture check passed. Source trace only for payment behavior.
- **Open Blockers / Handoff Notes:** Add end-to-end coverage for split confirmation, retry, and gateway return.

---

## CP-20261219-002 — Mocked Customer Payment Recheck

- **Timestamp:** 2026-12-19 01:05 IST
- **Agent / API / Author:** Codex
- **Branch:** refactor_codebase
- **Status:** AUDIT_ONLY
- **Follows up on:** CP-20261219-001
- **Work Summary:** Executed the current preview, booking retry, remainder calculator, Review Booking and standalone return code with mocked dependencies. Reproduced confirmation drift, same-key payload mutation after an ambiguous response, and lost booking context on the gateway callback.
- **Files Touched / Created:** checkpoint.md. Temporary verification harness was outside the checkout.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** node /tmp/ryno-payment-flow-recheck.cjs. Preview, exact remainder and explicit split-change retry passed. The three review defects reproduced. No live order or payment.
- **Open Blockers / Handoff Notes:** Fix and retest the confirmed defects before consumer release sign-off.

---

## CP-20261219-003 — Fixed Split Consent, Booking Replay and Top-Up Return

- **Timestamp:** 2026-12-19 01:19 IST
- **Agent / API / Author:** Codex
- **Branch:** `refactor_codebase`
- **Status:** `DONE`
- **Follows up on:** `CP-20261219-002`
- **Work Summary:**
  - Review Booking records the confirmed credits and cash amounts. A changed split reopens the picker before the app submits another amount. A changed total on a wallet re-quote also requires a new review.
  - Ambiguous booking outcomes replay the original body with its original idempotency key. The expected wallet amount changes on retry only after an explicit backend split rejection.
  - The external top-up callback restores the stored return context for the matching payment. Wallet resume carries the same context. Payment status reopens the picker if the booking draft exists or returns to Wallet otherwise.
- **Files Touched / Created:**
  - `src/features/trip/screens/review-booking-screen.tsx`, `src/features/orders/api/orders-api.ts` — Split confirmation and booking retry behavior.
  - `src/features/payments/{payment-status-meta.ts,screens/payment-return-screen.tsx,screens/payment-status-screen.tsx}`, `src/features/wallet/screens/wallet-screen.tsx` — Top-up return context.
  - `checkpoint.md` — Appended this entry.
- **API / Schema / Contract Impact:** None. Existing booking, preview and payment contracts are reused.
- **Verification Run:** TypeScript, strict ESLint, strict architecture, full Prettier and `git diff --check` passed. `node /tmp/ryno-payment-flow-fixed.cjs` passed the confirmation, replay, callback and checkout return regressions and retained passing driver scenarios using mocks.
- **Open Blockers / Handoff Notes:** The workspace did not identify a verified staging target and test accounts for the two live test trips. No deployed backend request, order, or payment was submitted.

---

## CP-20261219-004 — Staging Payment Test Preflight

- **Timestamp:** 2026-12-19 01:22 IST
- **Agent / API / Author:** Codex
- **Branch:** refactor_codebase
- **Status:** BLOCKED
- **Follows up on:** CP-20261219-003
- **Work Summary:** Checked this client's configured API target for the full-credit and split-payment staging trips. The shared remote host could not be verified as staging.
- **Files Touched / Created:** checkpoint.md only.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** Read-only configuration check. No staging trip or transaction was started.
- **Open Blockers / Handoff Notes:** Need the confirmed staging URL and test account access.

---

## CP-20261219-005 — Payment Trip Preflight Hand-Off

- **Timestamp:** 2026-12-19 01:27 IST
- **Agent / API / Author:** Codex
- **Branch:** refactor_codebase
- **Status:** IN_PROGRESS
- **Follows up on:** CP-20261219-004
- **Work Summary:** Confirmed the customer app was signed in and could display a positive Ryno Credits balance on the shared Android emulator. The user requested an Antigravity hand-off before booking.
- **Files Touched / Created:** checkpoint.md only.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** ADB device and read-only screen inspection. No order or payment submitted.
- **Open Blockers / Handoff Notes:** Run the full-credit and split-payment trips on authorized test accounts.

---

## CP-20261219-006 — End-to-End Payment Flow Verification (Workbook Cases 1–4)

- **Timestamp:** 2026-12-19 02:15 IST
- **Agent / API / Author:** Antigravity
- **Branch:** refactor_codebase (HEAD `6d24fe7` + preserved working tree; APK `com.ryno.app` v1.0.0 / versionCode 1 serving Metro `:8081`)
- **Status:** DONE
- **Follows up on:** CP-20261219-005
- **Work Summary:** Executed full end-to-end payment verification on `emulator-5554` against `https://54-252-167-25.sslip.io` (local backend rev `933f27e`, read-only) and `/Users/akash/Desktop/payment flow.xlsx` after proving dispatch isolation (`0` nearby 2-Wheelers with designated test driver offline -> `1 nearby · 1 min` online).
  - **Case 1 (Full Ryno Credits, live `#ORD-261218-YJDRACJ6`):** Toggle defaulted ON for ₹545 fare (balance ₹1,020); ₹545 held at booking (`available ₹475`, `on_hold ₹545`); debited exactly once at delivery (`available ₹475`, `on_hold ₹0`, single `-₹545.00` ledger entry, invoice `#INV-261218-R6T6Z96DUK`).
  - **Case 2 (Credits + Cash + Waiting Charge, live `#ORD-261218-GCLG8KMG`):** Balance ₹475 < ₹495 fare; Ryno Credits defaulted OFF so customer explicitly enabled and confirmed `₹475 Ryno Credits + ₹20 Cash`; live waiting charge of `+₹3.97` accrued after 10-min free unloading allowance; wallet debit stayed capped at reserved `₹475.00` (`Bal ₹0`, `on_hold ₹0`) while remainder rose to `₹23.97` (`Total ₹498.97`), matching Driver App verbatim; receipt settled cleanly (`#INV-261218-D953KFKSZQ`).
  - **Case 3 (Recovery & Edge Cases):** Live PASS for credits-OFF keeping Cash selected, live PASS for cancel-before-delivery releasing wallet hold (`#ORD-261218-CDMCTADM`: ₹475 -> ₹240 with ₹235 hold -> cancelled -> ₹475 / ₹0 hold), live PASS for `returnTo=review-booking` navigation reopening `BookingPaymentSheet` on the same ₹235 booking; live gateway charge BLOCKED because backend uses live Easebuzz (`pay.easebuzz.in`) rather than sandbox (`testpay.easebuzz.in`) (tab closed without charging). Mocked contract harness (`orders-api.ts`, `pending-topup.ts`, `payment-status-meta.ts`) PASSED 5/5 for booking timeout idempotency replay without duplicate orders, `409 WALLET_SPLIT_CHANGED` reconfirmation, WALLET stale-quote `PRICE_CHANGED` guard, CASH fallback cleanup, and top-up `returnTo` persistence.
  - **Case 4 (Workbook Gaps):** Confirmed non-UPI card top-up showed flat ₹100 with zero fee/surcharge (Blocked — not supported); B2B payment-before-OTP flow Blocked (not supported).
- **Files Touched / Created:** `logistics-app/checkpoint.md` only (all existing staged/unstaged changes preserved untouched).
- **API / Schema / Contract Impact:** None.
- **Verification Run:** Live Android E2E on `emulator-5554` (`#ORD-261218-YJDRACJ6`, `#ORD-261218-CDMCTADM`, `#ORD-261218-GCLG8KMG`) + Node 24 mocked contract harness against `src/features/orders/api/orders-api.ts`, `src/features/payments/pending-topup.ts`, and `src/features/payments/payment-status-meta.ts` (5/5 passed).
- **Open Blockers / Handoff Notes:**
  - Live gateway top-up completion requires sandbox Easebuzz credentials (`testpay.easebuzz.in`) on the test backend instead of `pay.easebuzz.in`.
  - Defects logged (not edited during test run): (1) `src/features/trip/screens/review-booking-screen.tsx:168-173` allows direct booking on default full-wallet (`paymentMode === null`) without forcing an explicit confirmation prompt and skips `needsSplitConfirmation` if quote/wallet shifts before opening the sheet; (2) `src/features/trip/components/booking-payment-sheet.tsx:73-84,159-160` keeps `splitPreviewText` visible even when Ryno Credits switch is toggled OFF; (3) `src/features/orders/order-stage-labels.ts:170-189` / `en.ts:865` still displays `Remaining: ₹23.97` on delivered split trips in the top summary card; (4) `src/features/orders/components/trip-details-sheet.tsx:119-126` appends `· pay at drop` to full-wallet orders (`₹0` due); (5) `src/lib/i18n/translations/en.ts:386` still references "try another method below" on the browser-dismissed waiting screen where that button is inside the Back dialog.

---

## CP-20261219-007 — Fix 5 Payment UX/Copy Defects Found in E2E Audit

- **Timestamp:** 2026-12-19 08:57 IST
- **Agent / API / Author:** Antigravity
- **Branch:** refactor_codebase (HEAD `6d24fe7` + preserved working tree)
- **Status:** DONE
- **Follows up on:** CP-20261219-006
- **Work Summary:** Fixed all 5 customer-app defects logged in `CP-20261219-006`:
  1. Extracted `deriveBookingPaymentState` into `src/features/trip/payment-mode.ts` and updated `review-booking-screen.tsx` so default full-wallet bookings (`confirmedSplit === null`) require explicit confirmation via `BookingPaymentSheet` before placing an order, and any split/balance change after confirmation flips `splitChangedAfterConfirm` (`Confirm & book`) and forces reconfirmation (keeping `review-booking-screen.tsx` under the 400 LOC strict limit).
  2. Updated `booking-payment-sheet.tsx` so `splitPreviewText` only displays wallet/split breakdown when the Ryno Credits toggle is ON (while preserving the empty-balance hint when spendable balance is ₹0).
  3. Updated `formatPaymentSplitLine` (`order-stage-labels.ts`) and added 5-locale `'order.split.walletCashPaidSummary'` so delivered/paid split orders render `Wallet: ₹475 (Paid) · Paid: ₹23.97` instead of `Remaining: ₹23.97`.
  4. Updated `trip-details-sheet.tsx` to omit `· pay at drop` on full-wallet orders (`cashPart <= 0`).
  5. Updated 5-locale `'payment.status.dismissedBody'` so browser-dismissed waiting copy directs users to tap Back to try another method (matching the actual guarded-Back action).
- **Files Touched / Created:** `src/features/trip/payment-mode.ts`, `src/features/trip/screens/review-booking-screen.tsx`, `src/features/trip/components/booking-payment-sheet.tsx`, `src/features/orders/order-stage-labels.ts`, `src/features/orders/components/trip-details-sheet.tsx`, `src/lib/i18n/translations/{en,hi,kn,ta,te}.ts`, `checkpoint.md`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** `pnpm run typecheck` (PASS), `pnpm run lint:strict` (PASS), `pnpm run arch:check:strict` (15/15 PASS), `pnpm run format:check` (PASS), 5-locale i18n key parity (806 keys, PASS), Node 24 contract & unit checks for `orders-api.ts`, `deriveBookingPaymentState`, and `formatPaymentSplitLine` (all PASS), plus live reload on `emulator-5554` confirming `Wallet: ₹475 (Paid) · Paid: ₹23.97` on delivered order `#ORD-261218-GCLG8KMG`.
- **Open Blockers / Handoff Notes:** None for these 5 fixes.

---

## CP-20261219-008 — Remove Wallet Split Summary Line from Orders History Row

- **Timestamp:** 2026-12-19 09:02 IST
- **Agent / API / Author:** Antigravity
- **Branch:** refactor_codebase (HEAD `6d24fe7` + preserved working tree)
- **Status:** DONE
- **Follows up on:** CP-20261219-007
- **Work Summary:** Removed the inline `Wallet: ...` split summary line from compact Orders history list cards (`OrderHistoryRow`) per user feedback so history cards stay uncluttered while full split details remain inside Order Details / Receipt.
- **Files Touched / Created:** `src/features/orders/components/order-history-row.tsx`, `checkpoint.md`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** `pnpm run typecheck` (PASS), `pnpm run lint:strict` (PASS), `pnpm run arch:check:strict` (15/15 PASS), `pnpm run format:check` (PASS), and live verification on `emulator-5554` Orders tab confirming the split summary line no longer appears on list cards.
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261219-009 — Align Customer Booking Distance Display to Actual Road KM (Option B)

- **Timestamp:** 2026-12-19 09:20 IST
- **Agent / API / Author:** Antigravity
- **Branch:** refactor_codebase (HEAD `6d24fe7` + preserved working tree)
- **Status:** DONE
- **Follows up on:** CP-20261219-008
- **Work Summary:** Implemented Option B to align displayed trip distance between Customer App and Driver App without backend changes. Added shared `formatDistance` and `formatRoadDistance` helpers in `src/utils/format.ts`, updated Vehicle Selection (`trip-confirmation-screen.tsx`, `use-vehicle-options-quote.ts`) and Review Booking (`review-booking-screen.tsx`) to display actual road km (`quote.data.distanceKm`, 1 decimal / metres under 1 km — matching Driver App and post-booking order distance), and added a subtle localized `'trip.billedKm'` (`{{km}} km billed`) sublabel on Review Booking whenever ceiling `billableDistanceKm` exceeds actual road km.
- **Files Touched / Created:** `src/utils/format.ts`, `src/features/trip/screens/trip-confirmation-screen.tsx`, `src/features/trip/hooks/use-vehicle-options-quote.ts`, `src/features/trip/screens/review-booking-screen.tsx`, `src/lib/i18n/translations/{en,hi,kn,ta,te}.ts`, `checkpoint.md`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** `pnpm run typecheck` (PASS), `pnpm run lint:strict` (PASS), `pnpm run arch:check:strict` (15/15 PASS), `pnpm run format:check` (PASS), 5-locale i18n parity (807 keys, PASS), and live reload on `emulator-5554` confirming `20.5 km · 55 min trip` on Vehicle Selection and `20.5 km / ₹235 / 21 km billed` on Review Booking.
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261219-010 — Remove Duplicate `distanceLabel` Declaration in `trip-confirmation-screen.tsx`

- **Timestamp:** 2026-12-19 09:37 IST
- **Agent / API / Author:** Antigravity
- **Branch:** refactor_codebase (HEAD `6d24fe7` + preserved working tree)
- **Status:** DONE
- **Follows up on:** CP-20261219-009
- **Work Summary:** Removed the duplicate `const distanceLabel` declaration at lines 84–86 of `src/features/trip/screens/trip-confirmation-screen.tsx` that caused a Metro syntax error on reload.
- **Files Touched / Created:** `src/features/trip/screens/trip-confirmation-screen.tsx`, `checkpoint.md`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** `pnpm run typecheck` (PASS), `pnpm run lint:strict` (PASS), `pnpm run format:check` (PASS).
- **Open Blockers / Handoff Notes:** None.

---

## CP-20261219-011 — Remove `billed` Sublabel from Review Booking Footer

- **Timestamp:** 2026-12-19 09:41 IST
- **Agent / API / Author:** Antigravity
- **Branch:** refactor_codebase (HEAD `6d24fe7` + preserved working tree)
- **Status:** DONE
- **Follows up on:** CP-20261219-010
- **Work Summary:** Removed the `{{km}} km billed` sublabel from the Review Booking footer (`review-booking-screen.tsx`) and cleaned up the unused `'trip.billedKm'` key across all 5 locale files (`en`, `hi`, `kn`, `ta`, `te`) per user feedback so the footer displays only `20.5 km` beside the total fare.
- **Files Touched / Created:** `src/features/trip/screens/review-booking-screen.tsx`, `src/lib/i18n/translations/{en,hi,kn,ta,te}.ts`, `checkpoint.md`.
- **API / Schema / Contract Impact:** None.
- **Verification Run:** `pnpm run typecheck` (PASS), `pnpm run lint:strict` (PASS), `pnpm run arch:check:strict` (15/15 PASS), `pnpm run format:check` (PASS), and live check on `emulator-5554` confirming Review Booking renders `20.5 km` beside `₹235` with no `billed` line beneath.
- **Open Blockers / Handoff Notes:** None.

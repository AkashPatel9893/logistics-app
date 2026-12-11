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

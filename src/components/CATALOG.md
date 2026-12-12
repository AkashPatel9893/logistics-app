# Design System Catalog (`src/components/`)

Always import from the approved category barrel below instead of using raw `react-native` primitives or creating duplicate controls. If a needed component or token is missing, record the gap and confirm before adding a new primitive.

## `src/components/ui` (`@/components/ui`)

- **Primitives:** `AppView`, `AppText`, `AppPressable`, `AppTextInput`
- **Type scale:** size text only with `text-display-*`, `text-heading-*`, `text-label-*` (one-line UI text) or `text-paragraph-*` (wrapping text); values in `src/theme/typography.ts` and `src/global.css`. No `text-[Npx]` or `leading-*` (arch check).
- **Controls & Forms:** `Button`, `CloseButton` (the only × button: `plain` 44 pt for headers and row actions, `filled` 36 pt grey circle for sheets, `clear` 20 pt inside text fields), `TextField`, `OtpInput`, `StarRating`, `LiquidGlassBackButton` (`.ios.tsx` platform override)
- **Containers & Typography:** `Card`, `Divider`, `SectionLabel`
- **Icons:** `Icon` (backed by `react-native-nano-icons` / `lucide`), `IconBadge`, `XMarkIcon` (plain drawn ×; the font has only ×-in-a-circle)

## `src/components/layout` (`@/components/layout`)

- **Screen & Scroll Containers:** `AppSafeAreaView`, `AppScrollView`, `AppFlatList`, `AppKeyboardAvoidingView`, `AnimatedView`
- **Chrome & Navigation UI:** `ScreenHeader`, `FloatingTabBar` (`useFloatingTabBarInset`), `FocusAwareStatusBar`, `StatusBarScrim` (`useStatusBarScrim`)
- **Composite Layouts:** `MapSheet`, `ChatThread`
- **Responsive:** `ResponsiveColumn`, `useResponsiveLayout`, `useContentWidth`, `useMapOverlayInset` (phones, foldables, tablets; see README "Screen sizes")

## `src/components/media` (`@/components/media`)

- **Images & Vectors:** `AppImage` (`expo-image`), `AppSvg` (`react-native-svg`), `Avatar`, `VehicleImage`
- **Maps:** `AppMapView`, `AppMapCamera`, `AppMapMarker`, `AppMapPolyline`, `AppMapUserLocation`, `asMapLayer`, `MapPin`, `PinTether`

## `src/components/feedback` (`@/components/feedback`)

- **Overlays & Sheets:** `AppAlertHost`, `AppBottomSheet` (`AppBottomSheetProvider`), `BookingSheet` (`SheetOption`)
- **Loading & Empty States:** `AppSpinner`, `AppRefreshControl`, `Skeleton`, `EmptyState`, `OfflineBanner`

## Theme & Tokens (`@/theme`)

- **Semantic CSS tokens:** Defined in `src/global.css` (Uniwind / Tailwind v4) and read in JS via `useThemeColor` / `useThemeColors` (`@/theme/use-theme-color`).
- **JS Palettes:** `THEME_PALETTE` & `MAP_MARKER_PALETTE` (`@/theme`), `DARK_MAP_STYLE` (`@/theme`), motion constants (`@/theme/motion`).
- **Rule:** Zero hardcoded hex colors in `src/features/`.

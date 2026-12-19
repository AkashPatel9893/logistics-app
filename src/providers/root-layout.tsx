import type { ReactNode } from 'react';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';

import {
  AppAlertHost,
  AppBottomSheetProvider,
  AppUpdateHost,
  OfflineBanner,
} from '@/components/feedback';
import { AppKeyboardProvider, AppSafeAreaProvider, ResponsiveColumn } from '@/components/layout';
import { AppView } from '@/components/ui';
import { useThemeConfig } from '@/theme';
import { PushNotificationHost } from '@/providers/push-notification-host';
import { SplashHandoff } from '@/providers/splash-handoff';
import { LocationPromptHost } from '@/features/trip/location-prompt';
import { useScreenTransitions } from '@/hooks/use-stack-animation';
import { useThemeColor } from '@/theme/use-theme-color';
import { GestureHandlerRootView } from '@/services/native/gesture';
import { Stack, ThemeProvider } from '@/services/navigation';
import { APIProvider } from '@/providers/query-provider';
import { loadSelectedLanguage } from '@/lib/i18n';
import { hydrateAuth } from '@/store';
import { loadSelectedTheme } from '@/store/theme-store';

export { ErrorBoundary } from '@/services/navigation';

loadSelectedLanguage();
loadSelectedTheme();
hydrateAuth();

function Providers({ children }: { children: ReactNode }) {
  const navigationTheme = useThemeConfig();

  return (
    <GestureHandlerRootView className="flex-1">
      <AppKeyboardProvider>
        <AppSafeAreaProvider>
          {/* Keep APIProvider and ThemeProvider ABOVE AppBottomSheetProvider: modal sheets render at
              the sheet provider's host, so anything inside one that loads data (Trip details →
              OrderDocumentsCard) crashes with "No QueryClient set" if this order is swapped. */}
          <APIProvider>
            <ThemeProvider value={navigationTheme}>
              <AppBottomSheetProvider>
                {children}
                <LocationPromptHost />
                <PushNotificationHost />
                <AppAlertHost />
                <AppUpdateHost />
                <OfflineBanner />
              </AppBottomSheetProvider>
            </ThemeProvider>
          </APIProvider>
        </AppSafeAreaProvider>
      </AppKeyboardProvider>
    </GestureHandlerRootView>
  );
}

/** Map screens keep the map full width on tablets and open foldables; only their sheet narrows. */
const FULL_WIDTH_ROUTES: ReadonlySet<string> = new Set([
  'select-location-map',
  'add-stops',
  'trip-confirmation',
  'order-tracking',
  'track/[token]',
]);

function RootNavigator() {
  const transitions = useScreenTransitions();
  const backgroundColor = useThemeColor('background');

  return (
    <Stack
      screenLayout={({ route, children }) =>
        FULL_WIDTH_ROUTES.has(route.name) ? (
          <>{children}</>
        ) : (
          <ResponsiveColumn backgroundColor={backgroundColor}>{children}</ResponsiveColumn>
        )
      }
      screenOptions={{
        headerShown: false,
        animation: transitions.push,
        animationDuration: transitions.animationDuration,
        contentStyle: { backgroundColor },
      }}
    >
      <Stack.Screen name="(auth)" options={{ animation: transitions.fade }} />
      <Stack.Screen name="(tabs)" options={{ animation: transitions.fade }} />
      <Stack.Screen name="location-select" />
      <Stack.Screen name="select-location-map" options={{ animation: transitions.push }} />
      <Stack.Screen name="add-stops" options={{ animation: transitions.map }} />
      <Stack.Screen name="trip-confirmation" />
      <Stack.Screen name="review-booking" />
      <Stack.Screen name="offers" options={{ animation: transitions.modal }} />
      <Stack.Screen name="pay-with" options={{ animation: transitions.modal }} />
      <Stack.Screen name="order-tracking" options={{ animation: transitions.tracking }} />
      <Stack.Screen name="order-chat" />
      <Stack.Screen name="wallet" />
      <Stack.Screen name="payment-method" />
      <Stack.Screen name="add-money" options={{ animation: transitions.modal }} />
      <Stack.Screen name="checkout" options={{ animation: transitions.modal }} />
      {/* Swipe-back on payment-status is toggled dynamically via navigation.setOptions while waiting. */}
      <Stack.Screen name="payment-status" options={{ animation: transitions.fade }} />
      <Stack.Screen name="payments/return" options={{ animation: transitions.fade }} />
      <Stack.Screen name="support" />
      <Stack.Screen name="support-chat" />
      <Stack.Screen name="support-tickets" />
      <Stack.Screen name="support-ticket" />
      <Stack.Screen name="edit-profile" />
      <Stack.Screen name="refer-friends" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="delete-account" />
      <Stack.Screen name="saved-addresses" />
      <Stack.Screen name="legal" options={{ animation: transitions.modal }} />
      <Stack.Screen name="web-page" options={{ animation: transitions.modal }} />
      <Stack.Screen name="track/[token]" options={{ animation: transitions.modal }} />
    </Stack>
  );
}

export function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  const ready = fontsLoaded || Boolean(fontError);

  // The splash cover is on top from the first render; the app mounts under it once fonts are in.
  return (
    <AppView className="flex-1 bg-background">
      {ready ? (
        <Providers>
          <RootNavigator />
        </Providers>
      ) : null}
      <SplashHandoff ready={ready} />
    </AppView>
  );
}

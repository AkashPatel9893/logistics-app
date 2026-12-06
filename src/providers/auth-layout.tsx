import { useScreenTransitions } from '@/hooks/use-stack-animation';
import { Redirect, Stack, useSegments } from '@/services/navigation';
import { STORAGE_KEYS, useStorageBoolean } from '@/services/storage';
import { useAuthStore } from '@/store';
import { useThemeColor } from '@/theme/use-theme-color';

export const unstable_settings = {
  anchor: 'index',
};

export function AuthLayout() {
  const isSignedIn = useAuthStore((state) => state.status === 'signIn');
  const isOnboarded = useAuthStore((state) => state.user?.isOnboarded === true);
  const [isFirstTime] = useStorageBoolean(STORAGE_KEYS.IS_FIRST_TIME);
  const currentScreen = useSegments().at(-1);
  const isOnOnboarding = currentScreen === 'onboarding';
  const isOnWelcome = currentScreen === 'welcome';
  const isOnOtp = currentScreen === 'otp';
  const transitions = useScreenTransitions();
  const backgroundColor = useThemeColor('background');

  if (isSignedIn && isOnboarded) return <Redirect href="/home" />;
  if (isSignedIn && !isOnOnboarding) return <Redirect href="/onboarding" />;
  if (!isSignedIn && isOnOnboarding) return <Redirect href="/" />;
  if (!isSignedIn && isFirstTime !== false && !isOnWelcome && !isOnOtp) {
    return <Redirect href="/welcome" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: transitions.push,
        animationDuration: transitions.animationDuration,
        contentStyle: { backgroundColor },
      }}
    >
      <Stack.Screen name="welcome" options={{ animation: transitions.fade }} />
      <Stack.Screen name="index" />
      <Stack.Screen name="otp" />
      <Stack.Screen name="onboarding" />
    </Stack>
  );
}

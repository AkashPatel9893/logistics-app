import * as SplashScreen from 'expo-splash-screen';

void SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 0, fade: false });

const MAX_SPLASH_MS = 4000;

let hidden = false;

export function hideSplash(): void {
  if (hidden) return;
  hidden = true;
  void SplashScreen.hideAsync().catch(() => {});
}

setTimeout(hideSplash, MAX_SPLASH_MS);

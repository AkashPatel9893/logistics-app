import * as SplashScreen from 'expo-splash-screen';

void SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 250, fade: true });

const MAX_SPLASH_MS = 4000;

let hidden = false;
let held = false;

export function hideSplash(): void {
  if (hidden) return;
  hidden = true;
  void SplashScreen.hideAsync().catch(() => {});
}

export function holdSplash(): void {
  held = true;
}

export function hideSplashUnlessHeld(): void {
  if (!held) hideSplash();
}

setTimeout(hideSplash, MAX_SPLASH_MS);

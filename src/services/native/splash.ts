import * as SplashScreen from 'expo-splash-screen';

// Released as soon as JS starts, on purpose. While expo-splash-screen holds the splash it stops
// the app window drawing, and once Android hands the splash to the app that showed as a black
// screen until React's first frame. Released early with a short fade, the splash fades straight
// into the app background and `SplashHandoff` covers the rest until the first screen is ready.
// Keep the fade: with an instant exit nothing draws until React mounts, and the black comes back.
SplashScreen.setOptions({ duration: 200, fade: true });
SplashScreen.hide();

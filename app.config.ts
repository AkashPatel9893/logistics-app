import type { ExpoConfig, ConfigContext } from 'expo/config';

declare const __dirname: string;

// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('node:fs') as { existsSync: (targetPath: string) => boolean };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('node:path') as { join: (...segments: string[]) => string };

const HAS_IOS_GOOGLE_SERVICES = fs.existsSync(path.join(__dirname, 'GoogleService-Info.plist'));

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Ryno',
  slug: 'ryno',
  version: '1.0.0',
  platforms: ['ios', 'android'],
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'ryno',
  userInterfaceStyle: 'automatic',
  backgroundColor: '#f9f8f5',
  ios: {
    bundleIdentifier: 'com.ryno.app',
    deploymentTarget: '17.0',
    supportsTablet: true,
    requireFullScreen: true,
    ...(HAS_IOS_GOOGLE_SERVICES ? { googleServicesFile: './GoogleService-Info.plist' } : {}),
    infoPlist: {
      UIBackgroundModes: ['remote-notification'],
    },
  },
  android: {
    package: 'com.ryno.app',
    googleServicesFile: './google-services.json',
    adaptiveIcon: {
      backgroundColor: '#FF5A1F',
      foregroundImage: './assets/images/android-icon-foreground.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        // Same colour as the app background, so the splash fades straight into the first screen.
        image: './assets/images/splash-icon.png',
        imageWidth: 120,
        resizeMode: 'contain',
        backgroundColor: '#f9f8f5',
        dark: { image: './assets/images/splash-icon.png', backgroundColor: '#0a0a0a' },
      },
    ],
    ['./plugins/with-dark-window-background', { color: '#0a0a0a' }],
    './plugins/with-android-config-changes',
    './plugins/with-upi-queries',
    [
      'expo-secure-store',
      {
        faceIDPermission: false,
        configureAndroidBackup: false,
      },
    ],
    [
      'expo-notifications',
      {
        defaultChannel: 'trip-updates',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'Allow Ryno to access your photos to attach receipts or delivery proof.',
        cameraPermission: false,
        microphonePermission: false,
      },
    ],
    [
      'react-native-nano-icons',
      {
        iconSets: [
          {
            inputDir: './assets/icons/lucide',
          },
        ],
      },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Allow Ryno to access your location to set your address on the map.',
        locationAlwaysAndWhenInUsePermission: false,
        locationAlwaysPermission: false,
        motionUsagePermission: false,
      },
    ],
    [
      'react-native-maps',
      {
        iosGoogleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
        androidGoogleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
      },
    ],
    ...(HAS_IOS_GOOGLE_SERVICES
      ? ['@react-native-firebase/app', '@react-native-firebase/messaging']
      : ['./plugins/with-firebase-android-only']),
    [
      'expo-build-properties',
      {
        ios: {
          useFrameworks: 'static',
          forceStaticLinking: ['RNFBApp', 'RNFBMessaging'],
        },
        android: {
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
          extraProguardRules: `-keep class androidx.work.impl.WorkDatabase_Impl {
    public <init>();
}`,
        },
      },
    ],
    [
      'expo-font',
      {
        ios: {
          fonts: [
            'node_modules/@expo-google-fonts/plus-jakarta-sans/400Regular/PlusJakartaSans_400Regular.ttf',
            'node_modules/@expo-google-fonts/plus-jakarta-sans/500Medium/PlusJakartaSans_500Medium.ttf',
            'node_modules/@expo-google-fonts/plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf',
            'node_modules/@expo-google-fonts/plus-jakarta-sans/700Bold/PlusJakartaSans_700Bold.ttf',
            'node_modules/@expo-google-fonts/plus-jakarta-sans/800ExtraBold/PlusJakartaSans_800ExtraBold.ttf',
          ],
        },
        android: {
          fonts: [
            {
              fontFamily: 'Plus Jakarta Sans',
              fontDefinitions: [
                {
                  path: 'node_modules/@expo-google-fonts/plus-jakarta-sans/400Regular/PlusJakartaSans_400Regular.ttf',
                  weight: 400,
                },
                {
                  path: 'node_modules/@expo-google-fonts/plus-jakarta-sans/500Medium/PlusJakartaSans_500Medium.ttf',
                  weight: 500,
                },
                {
                  path: 'node_modules/@expo-google-fonts/plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf',
                  weight: 600,
                },
                {
                  path: 'node_modules/@expo-google-fonts/plus-jakarta-sans/700Bold/PlusJakartaSans_700Bold.ttf',
                  weight: 700,
                },
                {
                  path: 'node_modules/@expo-google-fonts/plus-jakarta-sans/800ExtraBold/PlusJakartaSans_800ExtraBold.ttf',
                  weight: 800,
                },
              ],
            },
          ],
        },
      },
    ],
    './plugins/with-security-hardening',
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});

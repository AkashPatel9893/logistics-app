import type { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Ryno',
  slug: 'ryno',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'ryno',
  userInterfaceStyle: 'automatic',
  // Window colour between the splash and the first screen (app background; dark one in the plugin).
  backgroundColor: '#f9f8f5',
  ios: {
    bundleIdentifier: 'com.ryno.app',
    config: {
      googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
    },
  },
  android: {
    package: 'com.ryno.app',
    googleServicesFile: './google-services.json',
    adaptiveIcon: {
      backgroundColor: '#000000',
      foregroundImage: './assets/images/android-icon-foreground.png',
    },
    predictiveBackGestureEnabled: false,
    config: {
      googleMaps: {
        apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
      },
    },
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        // Same colour as the app background, so the splash fades straight into the first screen.
        image: './assets/images/icon.png',
        imageWidth: 120,
        resizeMode: 'contain',
        backgroundColor: '#f9f8f5',
        dark: { image: './assets/images/icon.png', backgroundColor: '#0a0a0a' },
      },
    ],
    ['./plugins/with-dark-window-background', { color: '#0a0a0a' }],
    'expo-secure-store',
    'expo-notifications',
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
      },
    ],
    [
      'react-native-maps',
      {
        iosGoogleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
        androidGoogleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          // Room instantiates WorkManager's generated database through reflection.
          extraProguardRules: `-keep class androidx.work.impl.WorkDatabase_Impl {
    public <init>();
}`,
        },
        ios: {
          deploymentTarget: '17.0',
        },
      },
    ],
    [
      'expo-font',
      {
        ios: {
          fonts: [
            'node_modules/@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf',
            'node_modules/@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf',
            'node_modules/@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf',
            'node_modules/@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf',
          ],
        },
        android: {
          fonts: [
            {
              fontFamily: 'Inter',
              fontDefinitions: [
                {
                  path: 'node_modules/@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf',
                  weight: 400,
                },
                {
                  path: 'node_modules/@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf',
                  weight: 500,
                },
                {
                  path: 'node_modules/@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf',
                  weight: 600,
                },
                {
                  path: 'node_modules/@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf',
                  weight: 700,
                },
              ],
            },
          ],
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});

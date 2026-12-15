import {
  AppState,
  BackHandler,
  Easing as NativeEasing,
  Keyboard,
  Linking,
  Platform,
  Share,
  StatusBar,
  useColorScheme,
  useWindowDimensions,
  type AppStateStatus,
  type ColorValue,
  type GestureResponderEvent,
  type ImageSourcePropType,
  type KeyboardTypeOptions,
  type LayoutChangeEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Alert } from './app-alert';

export {
  Alert,
  AppState,
  BackHandler,
  Keyboard,
  Linking,
  NativeEasing,
  Platform,
  Share,
  StatusBar,
  useColorScheme,
  useWindowDimensions,
  type AppStateStatus,
  type ColorValue,
  type GestureResponderEvent,
  type ImageSourcePropType,
  type KeyboardTypeOptions,
  type LayoutChangeEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
};

export function openExternalUrl(
  url: string,
  fallbackMessage: string,
  fallbackTitle = 'Unable to open',
): void {
  Linking.openURL(url).catch(() => Alert.alert(fallbackTitle, fallbackMessage));
}

export function shareText(message: string): Promise<void> {
  return Share.share({ message })
    .then(() => undefined)
    .catch(() => undefined);
}

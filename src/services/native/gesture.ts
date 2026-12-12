import {
  GestureDetector,
  GestureHandlerRootView as RNGestureHandlerRootView,
  ScrollView as RNGHScrollView,
  usePanGesture,
} from 'react-native-gesture-handler';
import { withUniwind } from 'uniwind';

export const GestureHandlerRootView = withUniwind(RNGestureHandlerRootView);
export const GestureScrollView = withUniwind(RNGHScrollView, {
  style: { fromClassName: 'className' },
  contentContainerStyle: { fromClassName: 'contentContainerClassName' },
});
export { GestureDetector, usePanGesture };

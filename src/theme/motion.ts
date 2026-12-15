import Animated, {
  cancelAnimation,
  cubicBezier,
  Easing,
  Extrapolation,
  FadeIn,
  FadeInDown,
  FadeInRight,
  FadeOut,
  interpolate,
  Keyframe,
  LinearTransition,
  ReduceMotion,
  SlideInLeft,
  SlideInRight,
  SlideOutLeft,
  SlideOutRight,
  useAnimatedProps,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useEvent,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

export {
  Animated,
  cancelAnimation,
  Easing,
  Extrapolation,
  FadeIn,
  FadeInDown,
  FadeInRight,
  FadeOut,
  interpolate,
  LinearTransition,
  ReduceMotion,
  scheduleOnRN,
  SlideInLeft,
  SlideInRight,
  SlideOutLeft,
  SlideOutRight,
  useAnimatedProps,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useEvent,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
};

export const ENTER_EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const MOVE_EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

export const CSS_EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

export const DURATION = {
  press: 100,
  small: 160,
  tab: 190,
  enter: 220,
  sheet: 280,
} as const;

export function staggerDelay(index: number, step = 32, max = 160): number {
  return Math.min(index * step, max);
}

export function enterFromBelow(index = 0) {
  return FadeInDown.duration(DURATION.enter)
    .delay(staggerDelay(index))
    .easing(ENTER_EASE_OUT)
    .withInitialValues({ opacity: 0, transform: [{ translateY: 10 }] })
    .reduceMotion(ReduceMotion.System);
}

export function listItemEnter(index: number, limit = 6) {
  return index < limit ? enterFromBelow(index) : undefined;
}

export function fadeEnter(delay = 0) {
  return FadeIn.duration(DURATION.small)
    .delay(delay)
    .easing(ENTER_EASE_OUT)
    .reduceMotion(ReduceMotion.System);
}

/** A dialog card arriving: a fade with a slight grow (0.96 → 1); off with Reduce Motion. */
export const DIALOG_ENTER = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.96 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: ENTER_EASE_OUT },
})
  .duration(DURATION.enter)
  .reduceMotion(ReduceMotion.System);

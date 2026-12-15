import { DURATION, LinearTransition, MOVE_EASE_IN_OUT, useReducedMotion } from '@/theme/motion';
import { Platform } from '@/services/native/native';

const LAYOUT_TRANSITION = LinearTransition.duration(DURATION.small).easing(MOVE_EASE_IN_OUT);

export function useLayoutTransition() {
  const reducedMotion = useReducedMotion();
  return reducedMotion || Platform.OS === 'android' ? undefined : LAYOUT_TRANSITION;
}

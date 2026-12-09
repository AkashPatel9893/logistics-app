import { useEffect, useState } from 'react';

import { AnimatedView } from '@/components/layout';
import {
  Easing,
  scheduleOnRN,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from '@/theme/motion';

/** Time for the first screen to draw under the cover before it fades. */
const SETTLE_MS = 120;
const FADE_MS = 220;

/**
 * A plain app-background cover on top of everything from the first render, so fonts loading and
 * the first screen mounting never show as a flash. It fades once the app is `ready`. The native
 * splash is already gone by then (see `services/native/splash.ts`); there is no logo motion.
 */
export function SplashHandoff({ ready }: { ready: boolean }) {
  const [visible, setVisible] = useState(true);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (!ready) return;
    opacity.set(
      withDelay(
        SETTLE_MS,
        withTiming(0, { duration: FADE_MS, easing: Easing.out(Easing.quad) }, (finished) => {
          if (finished) scheduleOnRN(setVisible, false);
        }),
      ),
    );
  }, [opacity, ready]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  if (!visible) return null;

  return (
    <AnimatedView
      pointerEvents="none"
      className="absolute inset-0 z-50 bg-background"
      style={style}
    />
  );
}

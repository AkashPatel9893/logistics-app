import { useEffect } from 'react';

import { AnimatedView } from '@/components/layout';
import { AppText, AppView } from '@/components/ui';
import {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from '@/theme/motion';

const LIFT = 14;
const PULSE_MS = 1400;
const PULSE_REST_MS = 900;
const TAIL = 8;
const CALLOUT_WIDTH = 320;
const CALLOUT_OVERHANG = 32;

export type CalloutSide = 'center' | 'left' | 'right';

const CALLOUT_SIDE = {
  center: { left: -CALLOUT_WIDTH / 2 },
  right: { left: CALLOUT_OVERHANG - CALLOUT_WIDTH },
  left: { left: -CALLOUT_OVERHANG },
} as const;

const CALLOUT_PIN_X = {
  center: CALLOUT_WIDTH / 2,
  right: CALLOUT_WIDTH - CALLOUT_OVERHANG,
  left: CALLOUT_OVERHANG,
} as const;

const CALLOUT_ALIGN = {
  center: 'items-center',
  right: 'items-end',
  left: 'items-start',
} as const;

export interface DeliveryPinProps {
  paddingTop: number;
  paddingBottom: number;
  paddingLeft?: number;
  paddingRight?: number;
  calloutSide?: CalloutSide;
  label?: string;
  isMoving?: boolean;
  /** Which marker sits in the pin head: green dot (pickup) or dark square (drop / stop). */
  kind?: 'pickup' | 'drop';
}

export function DeliveryPin({
  paddingTop,
  paddingBottom,
  paddingLeft = 0,
  paddingRight = 0,
  label,
  calloutSide = 'center',
  isMoving = false,
  kind = 'drop',
}: DeliveryPinProps) {
  const reducedMotion = useReducedMotion();
  const lift = useSharedValue(0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) return;
    lift.set(
      isMoving
        ? withTiming(1, { duration: 140, easing: Easing.out(Easing.quad) })
        : withSpring(0, { dampingRatio: 0.45, duration: 450 }),
    );
    if (isMoving) {
      cancelAnimation(pulse);
      pulse.set(withTiming(0, { duration: 120 }));
    } else {
      pulse.set(0);
      pulse.set(
        withRepeat(
          withSequence(
            withTiming(1, { duration: PULSE_MS, easing: Easing.out(Easing.quad) }),
            withDelay(PULSE_REST_MS, withTiming(1, { duration: 0 })),
            withTiming(0, { duration: 0 }),
          ),
          -1,
        ),
      );
    }
  }, [isMoving, reducedMotion, lift, pulse]);

  const pinStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -LIFT * lift.get() }],
  }));
  const shadowStyle = useAnimatedStyle(() => ({
    opacity: 0.45 - 0.25 * lift.get(),
    transform: [{ scale: 1 - 0.4 * lift.get() }],
  }));
  const pulseStyle = useAnimatedStyle(() => ({
    opacity: 0.45 * (1 - pulse.get()),
    transform: [{ scale: 0.25 + 1.1 * pulse.get() }],
  }));

  return (
    <AppView pointerEvents="none" className="absolute inset-0">
      <AppView
        center
        className="flex-1"
        style={{ paddingTop, paddingBottom, paddingLeft, paddingRight }}
      >
        <AppView className="size-0">
          {reducedMotion ? null : (
            <AnimatedView
              style={pulseStyle}
              className="absolute -left-[14px] -top-[14px] size-[28px] rounded-full border-2 border-neutral-900/40 bg-neutral-900/10"
            />
          )}
          <AnimatedView
            style={shadowStyle}
            className="absolute -left-[5px] -top-[2.5px] h-[5px] w-[10px] rounded-full bg-slate-900"
          />
          {label ? (
            <AnimatedView
              style={[CALLOUT_SIDE[calloutSide], pinStyle]}
              className={`absolute bottom-[46px] w-[320px] ${CALLOUT_ALIGN[calloutSide]}`}
            >
              <AppView className="rounded-full bg-neutral-900 px-3 py-1 shadow-callout dark:bg-neutral-800">
                <AppText className="text-label-xs font-semibold text-white">{label}</AppText>
              </AppView>
              <AppView
                style={{ left: CALLOUT_PIN_X[calloutSide] - TAIL / 2 }}
                className="absolute -bottom-[3px] size-[8px] rotate-45 rounded-[1.5px] bg-neutral-900 dark:bg-neutral-800"
              />
            </AnimatedView>
          ) : null}
          {/* White head with the pickup dot or drop square, on a thin stem whose tip is the spot. */}
          <AnimatedView
            style={pinStyle}
            className="absolute bottom-0 -left-[14px] w-[28px] items-center"
          >
            <AppView center className="size-[28px] rounded-full bg-white shadow-pin">
              {kind === 'pickup' ? (
                <AppView className="size-[10px] rounded-full bg-[#16A34A]" />
              ) : (
                <AppView className="size-[9px] rounded-[1.5px] bg-[#18181B]" />
              )}
            </AppView>
            <AppView className="h-[12px] w-[2px] rounded-b-full bg-[#18181B]" />
          </AnimatedView>
        </AppView>
      </AppView>
    </AppView>
  );
}

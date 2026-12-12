import { useEffect, useState, type ReactNode } from 'react';

import { AnimatedView, useMapOverlayInset } from '@/components/layout';
import { PinGlyph } from '@/components/media/map-pin';
import { AppPressable, AppText, AppView } from '@/components/ui';
import { GestureDetector, usePanGesture } from '@/services/native/gesture';
import {
  DURATION,
  ENTER_EASE_OUT,
  FadeIn,
  FadeOut,
  scheduleOnRN,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from '@/theme/motion';

/** Every step's header row is this tall, so the headers cross-fade in one slot. */
export const MORPH_HEADER_HEIGHT = 72;

const MORPH_MS = DURATION.sheet + 40;
/** How far (px) or how fast the top must be dragged before the sheet moves to the next step. */
const DRAG_DISTANCE = 90;
const DRAG_VELOCITY = 800;

export interface MorphSheetProps {
  /** Changes with the step: the header and body cross-fade while the sheet changes height. */
  stepKey: string;
  /** The step's 64-high header row; the sheet is dragged by it. */
  header: ReactNode;
  children: ReactNode;
  /** The whole sheet's height for steps that fill a set height (the list); else it fits the body. */
  fixedHeight?: number;
  /** Lifts the sheet (the keyboard's height while typing in it). */
  bottomOffset?: number;
  /** Background of this step's header and body. */
  surfaceClassName?: string;
  /** Set every frame to the sheet's top, measured up from the screen bottom. */
  topValue?: SharedValue<number>;
  onDragDown?: () => void;
  onDragUp?: () => void;
  /** Float as a pill this far above the screen bottom (with side gaps), instead of docking. */
  pillGap?: number;
}

const PILL_SIDE = 16;

/**
 * One sheet for the whole address flow: list, the pin pill and details are steps of it.
 * It stays on screen and only changes height (from its bottom edge, so the top edge rises or
 * falls), while the old step's content fades out and the new one fades in. Dragging the header
 * down (or up) moves to the step before (or after), continuing from where the finger let go.
 */
export function MorphSheet({
  stepKey,
  header,
  children,
  fixedHeight,
  bottomOffset = 0,
  surfaceClassName = 'bg-surface',
  topValue,
  onDragDown,
  onDragUp,
  pillGap,
}: MorphSheetProps) {
  const sideInset = useMapOverlayInset();
  // Each step's body height, as last measured. A step seen before starts morphing on its first
  // frame from the remembered size (corrected if its fresh layout differs); a new step holds the
  // current height until its body has laid out, so the sheet never heads for a wrong size.
  const [heights, setHeights] = useState<Record<string, number>>({});
  const bodyHeight = heights[stepKey] ?? null;
  const target = fixedHeight ?? (bodyHeight === null ? null : MORPH_HEADER_HEIGHT + bodyHeight);

  // A step with a set height (the list) opens at that height, so it arrives with the page's
  // slide instead of also rising from the bottom.
  const height = useSharedValue(fixedHeight ?? 0);
  const drag = useSharedValue(0);
  const lift = useSharedValue(bottomOffset);

  useEffect(() => {
    if (target === null) return;
    height.set(withTiming(target, { duration: MORPH_MS, easing: ENTER_EASE_OUT }));
  }, [target, height]);

  useEffect(() => {
    lift.set(withTiming(bottomOffset, { duration: DURATION.enter }));
  }, [bottomOffset, lift]);

  // 0 = docked sheet, 1 = floating pill: side and bottom gaps open up and the corners round off,
  // in step with the height change.
  const pill = useSharedValue(pillGap === undefined ? 0 : 1);
  const gap = useSharedValue(pillGap ?? 0);
  useEffect(() => {
    if (pillGap !== undefined) gap.set(pillGap);
    pill.set(
      withTiming(pillGap === undefined ? 0 : 1, { duration: MORPH_MS, easing: ENTER_EASE_OUT }),
    );
  }, [pillGap, pill, gap]);

  useAnimatedReaction(
    () => Math.max(0, height.get() - drag.get()) + lift.get() + gap.get() * pill.get(),
    (top) => topValue?.set(top),
  );

  const sheetStyle = useAnimatedStyle(() => {
    const p = pill.get();
    const topRadius = 24 + (MORPH_HEADER_HEIGHT / 2 - 24) * p;
    const bottomRadius = (MORPH_HEADER_HEIGHT / 2) * p;
    return {
      height: Math.max(MORPH_HEADER_HEIGHT, height.get() - drag.get()),
      bottom: lift.get() + gap.get() * p,
      left: sideInset + PILL_SIDE * p,
      right: sideInset + PILL_SIDE * p,
      borderTopLeftRadius: topRadius,
      borderTopRightRadius: topRadius,
      borderBottomLeftRadius: bottomRadius,
      borderBottomRightRadius: bottomRadius,
    };
  });
  const handleStyle = useAnimatedStyle(() => ({ opacity: 1 - pill.get() }));

  const canDragDown = Boolean(onDragDown);
  const canDragUp = Boolean(onDragUp);
  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    onUpdate: (event) => {
      const dy = event.translationY;
      if (dy > 0) drag.set(canDragDown ? dy : dy * 0.15);
      else drag.set(canDragUp ? dy * 0.6 : dy * 0.15);
    },
    onDeactivate: (event) => {
      const dy = event.translationY;
      const goDown = canDragDown && (dy > DRAG_DISTANCE || event.velocityY > DRAG_VELOCITY);
      const goUp = canDragUp && (dy < -DRAG_DISTANCE / 2 || event.velocityY < -DRAG_VELOCITY);
      if (goDown || goUp) {
        // Keep the top where the finger left it; the next step's height animates on from there.
        height.set(Math.max(MORPH_HEADER_HEIGHT, height.get() - drag.get()));
        drag.set(0);
        if (goDown && onDragDown) scheduleOnRN(onDragDown);
        if (goUp && onDragUp) scheduleOnRN(onDragUp);
      } else {
        drag.set(withTiming(0, { duration: DURATION.enter }));
      }
    },
  });

  const fadeIn = FadeIn.duration(DURATION.enter).delay(60);
  const fadeOut = FadeOut.duration(DURATION.small);

  return (
    <AnimatedView
      style={[sheetStyle, { boxShadow: '0 -2px 14px rgba(0, 0, 0, 0.18)', elevation: 16 }]}
      className="absolute z-30 overflow-hidden bg-surface"
    >
      <GestureDetector gesture={pan}>
        <AppView style={{ height: MORPH_HEADER_HEIGHT }}>
          <AnimatedView
            key={`header-${stepKey}`}
            entering={fadeIn}
            exiting={fadeOut}
            className={`absolute inset-0 justify-center ${surfaceClassName}`}
          >
            {header}
          </AnimatedView>
          <AnimatedView
            style={handleStyle}
            className="pointer-events-none absolute left-1/2 top-1.5 -ml-4 h-1 w-8 rounded-full bg-border-strong"
          />
        </AppView>
      </GestureDetector>
      <AppView className="flex-1">
        <AnimatedView
          key={`body-${stepKey}`}
          entering={fadeIn}
          exiting={fadeOut}
          onLayout={(event) => {
            const measured = event.nativeEvent.layout.height;
            setHeights((all) =>
              all[stepKey] === measured ? all : { ...all, [stepKey]: measured },
            );
          }}
          style={
            fixedHeight !== undefined ? { height: fixedHeight - MORPH_HEADER_HEIGHT } : undefined
          }
          className={`absolute inset-x-0 top-0 ${surfaceClassName}`}
        >
          {children}
        </AnimatedView>
      </AppView>
    </AnimatedView>
  );
}

/** A sheet header row: the stop's map marker, a title and one muted line (the pill uses it too). */
export function SheetHeaderRow({
  markerKind,
  title,
  subtitle,
  bordered = true,
  trailing,
  onPress,
  accessibilityHint,
}: {
  markerKind: 'pickup' | 'drop';
  title: string;
  subtitle: string;
  bordered?: boolean;
  trailing?: ReactNode;
  onPress?: () => void;
  accessibilityHint?: string;
}) {
  const rowClassName = `h-full flex-row items-center pl-3 pr-3.5 ${bordered ? 'border-b border-border/60 pt-2' : ''}`;
  const content = (
    <>
      <AppView center className="mr-3 size-11 rounded-full bg-surface-muted">
        <PinGlyph kind={markerKind} size={22} />
      </AppView>
      <AppView className="flex-1 pr-2">
        <AppText
          accessibilityRole="header"
          numberOfLines={1}
          className="text-label-md font-bold text-foreground"
        >
          {title}
        </AppText>
        <AppText numberOfLines={1} className="text-label-xs font-medium text-muted">
          {subtitle}
        </AppText>
      </AppView>
      {trailing}
    </>
  );
  // A plain row unless it does something: a disabled pressable is drawn faded.
  if (!onPress) return <AppView className={rowClassName}>{content}</AppView>;
  return (
    <AppPressable
      onPress={onPress}
      pressScale={1}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}`}
      accessibilityHint={accessibilityHint}
      className={rowClassName}
    >
      {content}
    </AppPressable>
  );
}

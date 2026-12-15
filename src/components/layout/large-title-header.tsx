import type { ReactNode } from 'react';
import type { ScrollViewProps } from 'react-native';
import { withUniwind } from 'uniwind';

import { cn } from '@/utils/cn';
import {
  Animated,
  Extrapolation,
  interpolate,
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from '@/theme/motion';

import { AnimatedView } from './animated-view';
import { AppPressable } from '@/components/ui/app-pressable';
import { AppText } from '@/components/ui/app-text';
import { AppView } from '@/components/ui/app-view';
import { Icon } from '@/components/ui/icon';

/**
 * A title too long for its line (large text setting, small phone, a picture beside it) shrinks
 * to fit, down to 70%, before it is cut off. The visible title and its placeholder share this.
 */
const TITLE_FIT = { adjustsFontSizeToFit: true, minimumFontScale: 0.7 } as const;

/** The large title rests this far below the bar. */
const TITLE_GAP = 8;
/** Scroll distance over which the large title collapses into the bar (about its own height). */
const COLLAPSE_DISTANCE = 44;
/** A drag released slower than this (points per ms) snaps; a fling snaps when it settles. */
const SNAP_VELOCITY = 0.3;

const StyledAnimatedScrollView = withUniwind(Animated.ScrollView);

/**
 * iOS-style large title: the screen's title starts big under the bar and, as the page scrolls,
 * moves up into the bar and shrinks (see `LargeTitleBar`). Scrolling back to the top brings it
 * back. Driven by the scroll position on the UI thread, so it follows the
 * finger exactly; a release half-way snaps to fully open or fully collapsed.
 */
export function useLargeTitle(initialTitleY = TITLE_GAP) {
  const scrollY = useSharedValue(0);
  /**
   * Where the title sits in the scroll content (top of its text). 8 for a title right under the
   * bar; a page whose title sits lower (below a map) sets it from `onLayout`. Below 0 = not
   * measured yet, and the title stays hidden.
   */
  const titleY = useSharedValue(initialTitleY);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  const snap = (y: number) => {
    'worklet';
    const start = Math.max(titleY.get() - TITLE_GAP, 0);
    if (y <= start || y >= start + COLLAPSE_DISTANCE) return;
    const target = y < start + COLLAPSE_DISTANCE / 2 ? start : start + COLLAPSE_DISTANCE;
    scrollTo(scrollRef, 0, target, true);
  };

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.set(event.contentOffset.y);
    },
    onEndDrag: (event) => {
      if (Math.abs(event.velocity?.y ?? 0) < SNAP_VELOCITY) snap(event.contentOffset.y);
    },
    onMomentumEnd: (event) => {
      snap(event.contentOffset.y);
    },
  });

  return { scrollY, titleY, scrollRef, onScroll };
}

export type LargeTitleState = ReturnType<typeof useLargeTitle>;

export interface LargeTitleBarProps {
  title: string;
  scrollY: SharedValue<number>;
  onBack?: () => void;
  /** Replaces the back arrow (e.g. a close button). */
  leading?: ReactNode;
  right?: ReactNode;
  /** From `useLargeTitle()`, for a title that rests lower in the page. */
  titleY?: SharedValue<number>;
  /** Space kept clear on the right of the resting title (e.g. for an avatar). Default 20. */
  titleInsetRight?: number;
  /** Left edge of the resting title; match the content's padding. Default 20. */
  titleInsetLeft?: number;
}

/** Bar height (shorter on tab pages with no buttons); the large title rests 8 below it. */
const BAR_HEIGHT = 56;
const BAR_HEIGHT_BARE = 44;
const TITLE_LEFT = 20;
const LARGE_SIZE = 36;
const SMALL_SIZE = 17;
const END_SCALE = SMALL_SIZE / LARGE_SIZE;

/**
 * The 56 pt bar with one title that travels: it rests big under the bar, and as the page scrolls
 * it moves up into the bar and shrinks to the bar's size, centred between the buttons. Scrolling
 * back reverses it. One text throughout, so nothing swaps or cross-fades.
 */
export function LargeTitleBar({
  title,
  scrollY,
  onBack,
  leading,
  right,
  titleY,
  titleInsetRight = TITLE_LEFT,
  titleInsetLeft = TITLE_LEFT,
}: LargeTitleBarProps) {
  const bare = !leading && !onBack && !right;
  const barHeight = bare ? BAR_HEIGHT_BARE : BAR_HEIGHT;
  const titleTop = barHeight + TITLE_GAP;
  const barWidth = useSharedValue(0);
  const titleWidth = useSharedValue(0);
  const titleHeight = useSharedValue(0);

  const titleStyle = useAnimatedStyle(() => {
    const y = scrollY.get();
    const restY = titleY ? titleY.get() : TITLE_GAP;
    // How far the page scrolls before the title reaches the spot right under the bar: until
    // then it scrolls with the content, then it moves into the bar and shrinks.
    const start = Math.max(restY - TITLE_GAP, 0);
    const collapseDistance = Math.max(titleHeight.get(), COLLAPSE_DISTANCE);
    const p = interpolate(y, [start, start + collapseDistance], [0, 1], Extrapolation.CLAMP);
    const minEndX = bare ? titleInsetLeft : Math.max(titleInsetLeft, 56);
    const endX = Math.max((barWidth.get() - titleWidth.get() * END_SCALE) / 2, minEndX);
    const endY = (barHeight - titleHeight.get() * END_SCALE) / 2;
    // Pulled down past the top: follow the content and grow a little, as on iOS.
    const pull = Math.max(-y, 0);
    const pullScale = interpolate(pull, [0, 120], [1, 1.1], Extrapolation.CLAMP);
    return {
      opacity: restY < 0 ? 0 : 1,
      transform: [
        { translateX: (endX - titleInsetLeft) * p },
        { translateY: start - Math.min(y, start) + (endY - titleTop) * p },
        { scale: (1 + (END_SCALE - 1) * p) * pullScale },
      ],
      transformOrigin: 'left top',
    };
  });
  const hairlineStyle = useAnimatedStyle(() => {
    const start = Math.max((titleY ? titleY.get() : TITLE_GAP) - TITLE_GAP, 0);
    return {
      opacity: interpolate(
        scrollY.get(),
        [start + COLLAPSE_DISTANCE, start + COLLAPSE_DISTANCE + 16],
        [0, 1],
        Extrapolation.CLAMP,
      ),
    };
  });

  return (
    <AppView
      onLayout={(event) => barWidth.set(event.nativeEvent.layout.width)}
      style={{ height: barHeight }}
      className="z-10 flex-row items-center justify-between bg-background px-2"
    >
      <AnimatedView
        pointerEvents="none"
        style={hairlineStyle}
        className="absolute inset-x-0 bottom-0 h-px bg-divider"
      />
      <AnimatedView
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[{ top: titleTop, left: titleInsetLeft, right: titleInsetRight }, titleStyle]}
        className="absolute items-start"
      >
        <AppText
          numberOfLines={1}
          {...TITLE_FIT}
          onLayout={(event) => {
            titleWidth.set(event.nativeEvent.layout.width);
            titleHeight.set(event.nativeEvent.layout.height);
          }}
          className="text-heading-xl font-bold tracking-tight text-foreground"
        >
          {title}
        </AppText>
      </AnimatedView>
      {bare
        ? null
        : (leading ??
          (onBack ? (
            <AppPressable
              onPress={onBack}
              hitSlop={8}
              pressScale={0.92}
              accessibilityRole="button"
              accessibilityLabel="Back"
              className="size-11 items-center justify-center rounded-full active:bg-surface-muted"
            >
              <AppView className="-ml-0.5">
                <Icon name="chevron.left" size={24} tone="foreground" />
              </AppView>
            </AppPressable>
          ) : (
            <AppView className="size-11" />
          )))}
      {bare ? null : (right ?? <AppView className="size-11" />)}
    </AppView>
  );
}

export interface LargeTitleProps {
  title: string;
  className?: string;
}

/**
 * Holds the large title's place at the top of the scrolling content (the visible title is drawn by
 * `LargeTitleBar`, which moves it into the bar). Keep the content's side padding at 20.
 */
export function LargeTitle({ title, className }: LargeTitleProps) {
  return (
    <AppView className={cn('mt-2', className)}>
      <AppText
        accessibilityRole="header"
        numberOfLines={1}
        {...TITLE_FIT}
        className="text-heading-xl font-bold tracking-tight text-foreground opacity-0"
      >
        {title}
      </AppText>
    </AppView>
  );
}

export interface LargeTitleScrollViewProps extends Omit<ScrollViewProps, 'onScroll'> {
  /** From `useLargeTitle()`. */
  scrollRef: LargeTitleState['scrollRef'];
  onScroll: LargeTitleState['onScroll'];
  className?: string;
  contentContainerClassName?: string;
}

/** The scroll view that drives the large title (an animated ScrollView with the app's defaults). */
export function LargeTitleScrollView({
  scrollRef,
  onScroll,
  className,
  contentContainerClassName,
  showsVerticalScrollIndicator = false,
  keyboardShouldPersistTaps = 'handled',
  ...props
}: LargeTitleScrollViewProps) {
  return (
    <StyledAnimatedScrollView
      ref={scrollRef}
      onScroll={onScroll}
      scrollEventThrottle={16}
      className={cn('flex-1', className)}
      contentContainerClassName={cn('grow', contentContainerClassName)}
      showsVerticalScrollIndicator={showsVerticalScrollIndicator}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      {...props}
    />
  );
}

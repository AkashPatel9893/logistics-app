import { useCallback, useEffect, useState } from 'react';
import { useWindowDimensions, type ImageSourcePropType } from 'react-native';

import { AnimatedView, FocusAwareStatusBar } from '@/components/layout';
import { AppImage } from '@/components/media';
import { AppPressable, AppText, AppView, Button } from '@/components/ui';
import { Gesture, GestureDetector } from '@/services/native/gesture';
import { haptics } from '@/services/native/haptics';
import { useRouter } from '@/services/navigation';
import { STORAGE_KEYS, useStorageBoolean } from '@/services/storage';
import {
  Easing,
  Extrapolation,
  interpolate,
  scheduleOnRN,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
  type SharedValue,
} from '@/theme/motion';

const AUTO_ADVANCE_MS = 3500;

interface WelcomeSlide {
  id: string;
  title: string;
  subtitle: string;
  image: ImageSourcePropType;
}

const SLIDES: readonly WelcomeSlide[] = [
  {
    id: 'welcome',
    title: 'Welcome to Ryno',
    subtitle: 'Send or receive anything across\nthe city, any time.',
    image: require('@/assets/images/onboarding-vehicles.png'),
  },
  {
    id: 'reliable',
    title: 'Your most reliable\ndelivery partner',
    subtitle: 'Handled with care, tracked live\nfrom pickup to drop.',
    image: require('@/assets/images/onboarding-tracking.png'),
  },
  {
    id: 'fares',
    title: 'Upfront fares,\nno surprises',
    subtitle: 'See the price before you book,\nfrom a parcel to a full truck.',
    image: require('@/assets/images/onboarding-pricing.png'),
  },
];

/** Step change: the old step clears in the first third, the new one sharpens in after. */
const STEP_MS = 760;
const STEP_EASE = Easing.bezier(0.5, 0, 0.2, 1);
/** How far past a step (in steps) it is fully gone; used to jump more than one step cleanly. */
const GONE = 0.6;
const SWIPE_DISTANCE = 0.18;
const SWIPE_VELOCITY = 500;

/** 0 when this step is showing, growing as `position` moves away from it. */
function stepDistance(position: number, index: number) {
  'worklet';
  return Math.abs(position - index);
}

interface SlideCardProps {
  slide: WelcomeSlide;
  index: number;
  imageSize: number;
  position: SharedValue<number>;
}

/**
 * One step of the intro, stacked on the others. Steps never show together: the leaving one blurs,
 * shrinks a touch and fades out, then the next one sharpens out of a heavy blur, artwork first and
 * the copy a beat later.
 */
function SlideCard({ slide, index, imageSize, position }: SlideCardProps) {
  const artworkStyle = useAnimatedStyle(() => {
    const d = stepDistance(position.value, index);
    return {
      opacity: interpolate(d, [0, 0.42], [1, 0], Extrapolation.CLAMP),
      transform: [{ scale: interpolate(d, [0, 0.45], [1, 0.95], Extrapolation.CLAMP) }],
      filter: [{ blur: interpolate(d, [0, 0.45], [0, 22], Extrapolation.CLAMP) }],
    };
  });

  const textStyle = useAnimatedStyle(() => {
    const d = stepDistance(position.value, index);
    return {
      opacity: interpolate(d, [0, 0.25], [1, 0], Extrapolation.CLAMP),
      transform: [{ translateY: interpolate(d, [0, 0.3], [0, 8], Extrapolation.CLAMP) }],
      filter: [{ blur: interpolate(d, [0, 0.25], [0, 12], Extrapolation.CLAMP) }],
    };
  });

  return (
    <AppView
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className="absolute inset-0 items-center px-6"
    >
      <AppView className="flex-1 items-center justify-center">
        <AnimatedView
          style={artworkStyle}
          className="items-center justify-center dark:rounded-[40px] dark:bg-white/95 dark:p-4"
        >
          <AppImage
            source={slide.image}
            style={{ width: imageSize, height: imageSize }}
            contentFit="contain"
            priority="high"
            transition={0}
          />
        </AnimatedView>
      </AppView>

      <AnimatedView style={textStyle} className="h-[148px] w-full max-w-[340px] items-center">
        <AppText className="text-center text-[30px] font-bold leading-[36px] tracking-[-0.8px] text-foreground">
          {slide.title}
        </AppText>
        <AppText className="mt-3 text-center text-[15px] leading-[22px] text-muted">
          {slide.subtitle}
        </AppText>
      </AnimatedView>
    </AppView>
  );
}

function PaginationDot({ index, position }: { index: number; position: SharedValue<number> }) {
  const dotStyle = useAnimatedStyle(() => {
    const d = Math.min(stepDistance(position.value, index), 1);
    return {
      width: interpolate(d, [0, 1], [24, 6]),
      opacity: interpolate(d, [0, 1], [1, 0.2]),
    };
  });

  return <AnimatedView style={dotStyle} className="h-1.5 rounded-full bg-foreground" />;
}

export function WelcomeScreen() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const [, setIsFirstTime] = useStorageBoolean(STORAGE_KEYS.IS_FIRST_TIME);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const position = useSharedValue(0);

  const imageSize = Math.round(Math.min(width * 0.88, height * 0.44, 400));
  const isLastSlide = activeIndex === SLIDES.length - 1;

  const goTo = useCallback(
    (target: number) => {
      setActiveIndex(target);
      setIsDragging(false);
      if (reducedMotion) {
        position.set(withTiming(target, { duration: 200 }));
        return;
      }
      const from = position.get();
      const distance = Math.abs(target - from);
      if (distance <= 1) {
        // After a swipe only part of the step is left: take only that part of the time.
        const duration = Math.max(280, STEP_MS * distance);
        position.set(withTiming(target, { duration, easing: STEP_EASE }));
        return;
      }
      // More than one step (the loop back to the first): fade the current one out, jump to just
      // beside the target, and sharpen it in, so the steps in between never flash.
      const dir = Math.sign(target - from);
      position.set(
        withSequence(
          withTiming(from + dir * GONE, {
            duration: STEP_MS * 0.35,
            easing: Easing.in(Easing.quad),
          }),
          withTiming(target - dir * GONE, { duration: 0 }),
          withTiming(target, { duration: STEP_MS * 0.65, easing: Easing.out(Easing.cubic) }),
        ),
      );
    },
    [position, reducedMotion],
  );

  useEffect(() => {
    if (reducedMotion || isDragging) return;
    const timer = setTimeout(() => goTo((activeIndex + 1) % SLIDES.length), AUTO_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [activeIndex, goTo, isDragging, reducedMotion]);

  // Swipe scrubs the blend; letting go settles on the next or previous step, or back.
  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-14, 14])
    .onStart(() => {
      scheduleOnRN(setIsDragging, true);
    })
    .onUpdate((event) => {
      const shift = Math.max(-1, Math.min(1, -event.translationX / width));
      position.set(Math.max(0, Math.min(SLIDES.length - 1, activeIndex + shift)));
    })
    .onEnd((event) => {
      const swipedForward =
        event.translationX < -width * SWIPE_DISTANCE || event.velocityX < -SWIPE_VELOCITY;
      const swipedBack =
        event.translationX > width * SWIPE_DISTANCE || event.velocityX > SWIPE_VELOCITY;
      const step = swipedForward ? 1 : swipedBack ? -1 : 0;
      scheduleOnRN(goTo, Math.max(0, Math.min(SLIDES.length - 1, activeIndex + step)));
    });

  const completeWelcome = useCallback(() => {
    haptics.tap();
    setIsFirstTime(false);
    router.replace('/');
  }, [router, setIsFirstTime]);

  const handleNext = useCallback(() => {
    if (isLastSlide) {
      completeWelcome();
      return;
    }
    haptics.tap();
    goTo(activeIndex + 1);
  }, [activeIndex, completeWelcome, goTo, isLastSlide]);

  return (
    <AppView className="flex-1 bg-background pb-safe pt-safe">
      <FocusAwareStatusBar />

      <AppView row className="h-14 items-center justify-between px-6">
        <AppText className="text-[22px] font-extrabold tracking-[-0.6px] text-foreground">
          Ryno
        </AppText>

        {!isLastSlide ? (
          <AppPressable
            onPress={completeWelcome}
            accessibilityRole="button"
            accessibilityLabel="Skip introduction"
            pressScale={0.95}
            hitSlop={8}
            className="h-9 justify-center rounded-full bg-surface-muted px-4"
          >
            <AppText className="text-[14px] font-semibold text-foreground">Skip</AppText>
          </AppPressable>
        ) : (
          <AppView className="h-9" />
        )}
      </AppView>

      <GestureDetector gesture={pan}>
        <AnimatedView
          className="flex-1"
          accessible
          accessibilityRole="text"
          accessibilityLabel={`${SLIDES[activeIndex].title.replace('\n', ' ')}. ${SLIDES[activeIndex].subtitle.replace('\n', ' ')}`}
        >
          {SLIDES.map((slide, index) => (
            <SlideCard
              key={slide.id}
              slide={slide}
              index={index}
              imageSize={imageSize}
              position={position}
            />
          ))}
        </AnimatedView>
      </GestureDetector>

      <AppView className="px-6 pb-4">
        <AppView row className="mb-6 items-center justify-center gap-1.5">
          {SLIDES.map((slide, index) => (
            <PaginationDot key={slide.id} index={index} position={position} />
          ))}
        </AppView>

        <Button
          label={isLastSlide ? 'Get started' : 'Next'}
          onPress={handleNext}
          className="h-14 rounded-full"
          textClassName="text-[17px] font-semibold"
        />
      </AppView>
    </AppView>
  );
}

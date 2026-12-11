import { AnimatedView, useAppSafeAreaInsets } from '@/components/layout';
import { AppImage } from '@/components/media';
import { AppText, AppView } from '@/components/ui';
import { useWindowDimensions } from '@/services/native/native';
import { DURATION, ENTER_EASE_OUT, fadeEnter, FadeInRight, ReduceMotion } from '@/theme/motion';

const HERO_TRUCK_IMAGE = require('@/assets/images/HeroTruck.webp');

/**
 * Phones shorter than this (iPhone SE, small Androids), or any phone with large text set, get a
 * compact hero so the number card fits above the keyboard.
 */
const NARROW_SCREEN_WIDTH = 380;
const SHORT_SCREEN_HEIGHT = 720;
const LARGE_TEXT_SCALE = 1.1;

/**
 * The orange hero at the top of the phone-number step, drawn like Home's: rounded bottom, the
 * line of copy on the left and the truck on the right. The form card overlaps its bottom edge.
 */
export function LoginHero() {
  const insets = useAppSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const compact =
    width <= NARROW_SCREEN_WIDTH || height < SHORT_SCREEN_HEIGHT || fontScale > LARGE_TEXT_SCALE;
  const topInset = Math.max(insets.top, compact ? 20 : 32) + (compact ? 4 : 10);

  return (
    <AppView
      className="w-full overflow-hidden rounded-b-[36px] bg-brand px-6"
      style={{ paddingTop: topInset, paddingBottom: compact ? 36 : 44 }}
    >
      <AppView
        row
        className={
          compact
            ? 'min-h-[84px] items-center justify-between'
            : 'min-h-[112px] items-center justify-between'
        }
      >
        <AnimatedView entering={fadeEnter(0)} className="z-10 flex-1 justify-center pr-2">
          {/* The hero copy keeps its design size: it is decoration, and grown it wraps to three
              lines and pushes the number field under the keyboard. */}
          <AppText
            maxFontSizeMultiplier={1}
            className="text-label-sm font-medium text-brand-foreground/85"
          >
            Welcome to Ryno
          </AppText>
          <AppText
            maxFontSizeMultiplier={1}
            className={
              compact
                ? 'mt-1 text-heading-xs font-bold tracking-[-0.3px] text-brand-foreground'
                : 'mt-1.5 text-heading-sm font-bold tracking-[-0.3px] text-brand-foreground'
            }
          >
            {'Send anything,\nanywhere today.'}
          </AppText>
        </AnimatedView>
        <AnimatedView
          center
          entering={FadeInRight.duration(DURATION.enter)
            .delay(40)
            .easing(ENTER_EASE_OUT)
            .withInitialValues({ opacity: 0, transform: [{ translateX: 12 }] })
            .reduceMotion(ReduceMotion.System)}
          className={compact ? 'relative h-[84px] w-[100px]' : 'relative h-[112px] w-[132px]'}
        >
          <AppImage
            source={HERO_TRUCK_IMAGE}
            contentFit="contain"
            priority="high"
            accessible={false}
            className="size-full scale-115"
          />
        </AnimatedView>
      </AppView>
    </AppView>
  );
}

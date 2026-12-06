import { AnimatedView, useAppSafeAreaInsets } from '@/components/layout';
import { AppImage } from '@/components/media';
import { AppText, AppView } from '@/components/ui';
import { DURATION, ENTER_EASE_OUT, fadeEnter, FadeInRight, ReduceMotion } from '@/theme/motion';

const HERO_TRUCK_IMAGE = require('@/assets/images/HeroTruck.webp');

/**
 * The orange hero at the top of the phone-number step, drawn like Home's: rounded bottom, the
 * line of copy on the left and the truck on the right. The form card overlaps its bottom edge.
 */
export function LoginHero() {
  const insets = useAppSafeAreaInsets();
  const topInset = Math.max(insets.top, 32) + 10;

  return (
    <AppView
      className="w-full overflow-hidden rounded-b-[36px] bg-brand px-6"
      style={{ paddingTop: topInset, paddingBottom: 44 }}
    >
      <AppView row className="min-h-[112px] items-center justify-between">
        <AnimatedView entering={fadeEnter(0)} className="z-10 flex-1 justify-center pr-2">
          <AppText className="text-[14px] font-medium text-brand-foreground/85">
            Welcome to Ryno
          </AppText>
          {/* Line height well above the size so descenders ("y", ",") aren't clipped on Android. */}
          <AppText className="mt-1.5 text-[26px] font-bold leading-[34px] tracking-[-0.3px] text-brand-foreground">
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
          className="relative h-[112px] w-[132px]"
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

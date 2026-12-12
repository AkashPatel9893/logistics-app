import type { ReactNode } from 'react';

import { AnimatedView, useAppSafeAreaInsets } from '@/components/layout';
import { AppImage } from '@/components/media';
import { AppText, AppView } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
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
 * language switcher cleanly above the headline + truck so nothing overlaps on small phones.
 */
export function LoginHero({ rightAction }: { rightAction?: ReactNode }) {
  const insets = useAppSafeAreaInsets();
  const { t } = useTranslation();
  const { width, height, fontScale } = useWindowDimensions();
  const compact =
    width <= NARROW_SCREEN_WIDTH || height < SHORT_SCREEN_HEIGHT || fontScale > LARGE_TEXT_SCALE;
  const topInset = Math.max(insets.top, compact ? 16 : 24) + (compact ? 4 : 8);

  return (
    <AppView
      className="w-full overflow-hidden rounded-b-[36px] bg-brand px-6"
      style={{ paddingTop: topInset, paddingBottom: compact ? 38 : 44 }}
    >
      <AppView row className="mb-1.5 items-center justify-between gap-2">
        <AppText
          allowFontScaling={false}
          numberOfLines={1}
          className="flex-1 text-label-sm font-medium text-brand-foreground/90"
        >
          {t('welcome.slide1.title')}
        </AppText>
        {rightAction}
      </AppView>

      <AppView
        row
        className={
          compact
            ? 'min-h-[76px] items-center justify-between'
            : 'min-h-[104px] items-center justify-between'
        }
      >
        <AnimatedView entering={fadeEnter(0)} className="z-10 flex-1 justify-center pr-2">
          {/* The hero copy keeps its design size: it is decoration, and grown it wraps to three
              lines and pushes the number field under the keyboard. */}
          <AppText
            allowFontScaling={false}
            className={
              compact
                ? 'text-heading-xs font-bold tracking-[-0.3px] text-brand-foreground'
                : 'text-heading-sm font-bold tracking-[-0.3px] text-brand-foreground'
            }
          >
            {`${t('home.heroLine1')}\n${t('home.heroLine2')}`}
          </AppText>
        </AnimatedView>
        <AnimatedView
          center
          entering={FadeInRight.duration(DURATION.enter)
            .delay(40)
            .easing(ENTER_EASE_OUT)
            .withInitialValues({ opacity: 0, transform: [{ translateX: 12 }] })
            .reduceMotion(ReduceMotion.System)}
          className={compact ? 'relative h-[76px] w-[96px]' : 'relative h-[104px] w-[128px]'}
        >
          <AppImage
            source={HERO_TRUCK_IMAGE}
            contentFit="contain"
            priority="high"
            accessible={false}
            className="size-full"
          />
        </AnimatedView>
      </AppView>
    </AppView>
  );
}

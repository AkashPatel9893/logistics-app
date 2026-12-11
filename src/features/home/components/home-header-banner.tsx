import { cn } from '@/utils/cn';
import { AnimatedView, useAppSafeAreaInsets } from '@/components/layout';
import { AppImage, PinGlyph } from '@/components/media';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { useWindowDimensions } from '@/services/native/native';
import { placeLine } from '@/utils/place-line';
import {
  DURATION,
  ENTER_EASE_OUT,
  enterFromBelow,
  fadeEnter,
  FadeInRight,
  ReduceMotion,
} from '@/theme/motion';

const HERO_TRUCK_IMAGE = require('@/assets/images/HeroTruck.webp');
const NARROW_SCREEN_WIDTH = 380;
const SHORT_SCREEN_HEIGHT = 720;

/**
 * "Good evening, Pavan" by the phone's clock, with the first word of the signed-in user's name;
 * the plain "Good evening" when there is no name yet.
 */
function greeting(userName: string | undefined): string {
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = userName?.trim().split(/\s+/)[0];
  return firstName ? `${hello}, ${firstName}` : hello;
}

export interface HomeHeaderBannerProps {
  /** The signed-in user's name, for "Good evening, {name}". */
  userName?: string;
  pickupLabel?: string;
  pickupAddress?: string;
  isLoadingLocation?: boolean;
  isLocationUnavailable?: boolean;
  onPress: () => void;
  onPressDrop: () => void;
}

export function HomeHeaderBanner({
  userName,
  pickupLabel,
  pickupAddress,
  isLoadingLocation = false,
  isLocationUnavailable = false,
  onPress,
  onPressDrop,
}: HomeHeaderBannerProps) {
  const insets = useAppSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const compact = width <= NARROW_SCREEN_WIDTH || height < SHORT_SCREEN_HEIGHT;

  const formattedAddress = isLocationUnavailable
    ? 'Location unavailable'
    : placeLine(pickupLabel, pickupAddress) ||
      (isLoadingLocation ? 'Locating your pickup point...' : 'Tap to set address on map');

  const topInset = Math.max(insets.top, compact ? 24 : 32) + (compact ? 6 : 10);

  return (
    <AppView className="relative w-full">
      <AppView
        className={cn(
          'relative w-full overflow-hidden rounded-b-[36px] bg-brand',
          compact ? 'px-5' : 'px-6',
        )}
        style={{ paddingTop: topInset, paddingBottom: compact ? 40 : 44 }}
      >
        <AppView
          row
          className={cn('items-center justify-between', compact ? 'min-h-[96px]' : 'min-h-[112px]')}
        >
          <AnimatedView entering={fadeEnter(0)} className="z-10 flex-1 justify-center pr-2">
            <AppText
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              className="text-label-sm font-medium text-brand-foreground/85"
            >
              {greeting(userName)}
            </AppText>
            {/* Two lines set tight: each is its own text at the font's full line height, so Android
                never trims the "y" and "g" tails, and the second is pulled up so the lines sit tight. */}
            <AppView
              accessible
              accessibilityRole="header"
              accessibilityLabel="Send anything, anywhere today."
              className="mt-1"
            >
              {['Send anything,', 'anywhere today.'].map((line, i) => (
                <AppText
                  key={line}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                  importantForAccessibility="no"
                  allowFontScaling={false}
                  className={cn(
                    compact
                      ? 'text-heading-xs font-bold tracking-[-0.3px] text-brand-foreground'
                      : 'text-heading-sm font-bold tracking-[-0.3px] text-brand-foreground',
                    i > 0 && (compact ? '-mt-[3px]' : '-mt-[5px]'),
                  )}
                >
                  {line}
                </AppText>
              ))}
            </AppView>
          </AnimatedView>
          <AnimatedView
            center
            entering={FadeInRight.duration(DURATION.enter)
              .delay(40)
              .easing(ENTER_EASE_OUT)
              .withInitialValues({ opacity: 0, transform: [{ translateX: 12 }] })
              .reduceMotion(ReduceMotion.System)}
            className={compact ? 'relative h-[92px] w-[104px]' : 'relative h-[112px] w-[132px]'}
          >
            <AppImage
              source={HERO_TRUCK_IMAGE}
              contentFit="contain"
              priority="high"
              className="size-full"
            />
          </AnimatedView>
        </AppView>
      </AppView>

      <AnimatedView entering={enterFromBelow(0)} className="z-20 -mt-8 px-4">
        <AppView className="w-full rounded-3xl border border-border/70 bg-surface p-3 pl-2 shadow-hero-card">
          {/* Each row owns its half of the connecting line so both pins stay centred on their
              row at every text size. */}
          <AppView className="flex-row items-stretch">
            <AppView accessible={false} className="w-9 items-center">
              <AppView className="flex-1" />
              <PinGlyph kind="pickup" size={16} />
              <AppView className="mt-0.5 w-[2px] flex-1 bg-foreground" />
            </AppView>
            <AppView className="flex-1 pb-1">
              <AppPressable
                onPress={onPress}
                accessibilityLabel={
                  isLocationUnavailable
                    ? 'Pick up from: location unavailable. Tap to set the pickup.'
                    : `Pick up from: ${formattedAddress}. Tap to change.`
                }
                accessibilityRole="button"
                pressScale={0.98}
                className="min-h-12 flex-row items-center py-1 pl-1.5"
              >
                <AppView className="flex-1 pr-2">
                  <AppText className="text-label-xs font-medium text-muted">Pickup</AppText>
                  <AppText
                    numberOfLines={1}
                    className={cn(
                      'text-label-md font-semibold tracking-tight',
                      isLocationUnavailable ? 'text-warning' : 'text-foreground',
                    )}
                  >
                    {formattedAddress}
                  </AppText>
                </AppView>
                <Icon name="chevron.right" size={17} tone="icon-subtle" />
              </AppPressable>
            </AppView>
          </AppView>

          <AppView className="flex-row items-stretch">
            <AppView accessible={false} className="w-9 items-center">
              <AppView className="mb-0.5 w-[2px] flex-1 bg-foreground" />
              <PinGlyph kind="drop" size={16} />
              <AppView className="flex-1" />
            </AppView>
            <AppView className="flex-1 pt-1">
              <AppPressable
                onPress={onPressDrop}
                accessibilityLabel="Where is it going? Set the drop location"
                accessibilityRole="button"
                pressScale={0.98}
                className="min-h-14 flex-row items-center rounded-2xl bg-surface-muted py-2 pl-4 pr-2.5"
              >
                <AppText
                  numberOfLines={1}
                  className="flex-1 pr-2 text-label-lg font-bold tracking-tight text-foreground"
                >
                  Where is it going?
                </AppText>
                <AppView center className="size-9 shrink-0 rounded-full bg-inverse">
                  <Icon name="arrow.right" size={16} tone="inverse-foreground" />
                </AppView>
              </AppPressable>
            </AppView>
          </AppView>
        </AppView>
      </AnimatedView>
    </AppView>
  );
}

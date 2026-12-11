import { cn } from '@/utils/cn';
import { AnimatedView, useAppSafeAreaInsets } from '@/components/layout';
import { AppImage, PinGlyph } from '@/components/media';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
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

  const formattedAddress = isLocationUnavailable
    ? 'Location unavailable'
    : placeLine(pickupLabel, pickupAddress) ||
      (isLoadingLocation ? 'Locating your pickup point...' : 'Tap to set address on map');

  const topInset = Math.max(insets.top, 32) + 10;

  return (
    <AppView className="relative w-full">
      <AppView
        className="relative w-full overflow-hidden rounded-b-[36px] bg-brand px-6"
        style={{ paddingTop: topInset, paddingBottom: 44 }}
      >
        <AppView row className="min-h-[112px] items-center justify-between">
          <AnimatedView entering={fadeEnter(0)} className="z-10 flex-1 justify-center pr-2">
            <AppText
              numberOfLines={1}
              className="text-label-sm font-medium text-brand-foreground/85"
            >
              {greeting(userName)}
            </AppText>
            {/* Two lines set tight: each is its own text at the font's full 34 px line, so Android
                never trims the "y" and "g" tails, and the second is pulled up 5 px so the lines sit
                29 px apart. A single text with a 29 px line height clips them. */}
            <AppView
              accessible
              accessibilityRole="header"
              accessibilityLabel="Send anything, anywhere today."
              className="mt-1"
            >
              {['Send anything,', 'anywhere today.'].map((line, i) => (
                <AppText
                  key={line}
                  importantForAccessibility="no"
                  className={cn(
                    'text-heading-sm font-bold tracking-[-0.3px] text-brand-foreground',
                    i > 0 && '-mt-[5px]',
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
            className="relative h-[112px] w-[132px]"
          >
            <AppImage
              source={HERO_TRUCK_IMAGE}
              contentFit="contain"
              priority="high"
              className="size-full scale-115"
            />
          </AnimatedView>
        </AppView>
      </AppView>

      <AnimatedView entering={enterFromBelow(0)} className="z-20 -mt-8 px-4">
        <AppView className="w-full flex-row rounded-3xl border border-border/70 bg-surface p-3 pl-2 shadow-hero-card">
          {/* The map's markers joined by the route line: green dot (pickup), dark square (drop),
              each centred on its row (pickup 48 high, 8 gap, drop field 56 high). */}
          <AppView accessible={false} className="w-9 items-center pt-4">
            <PinGlyph kind="pickup" size={16} />
            <AppView className="my-0.5 h-10 w-[2px] rounded-full bg-foreground" />
            <PinGlyph kind="drop" size={16} />
          </AppView>

          <AppView className="flex-1 gap-2">
            <AppPressable
              onPress={onPress}
              accessibilityLabel={
                isLocationUnavailable
                  ? 'Pick up from: location unavailable. Tap to set the pickup.'
                  : `Pick up from: ${formattedAddress}. Tap to change.`
              }
              accessibilityRole="button"
              pressScale={0.98}
              className="h-12 flex-row items-center pl-1.5"
            >
              <AppView className="flex-1 pr-2">
                <AppText className="text-label-xs font-medium text-muted">Pickup</AppText>
                <AppText
                  numberOfLines={1}
                  className={cn(
                    'text-label-md font-semibold tracking-tight',
                    isLocationUnavailable
                      ? 'text-amber-600 dark:text-amber-500'
                      : 'text-foreground',
                  )}
                >
                  {formattedAddress}
                </AppText>
              </AppView>
              <Icon name="chevron.right" size={17} tone="icon-subtle" weight="medium" />
            </AppPressable>

            <AppPressable
              onPress={onPressDrop}
              accessibilityLabel="Where is it going? Set the drop location"
              accessibilityRole="button"
              pressScale={0.98}
              className="h-14 flex-row items-center rounded-2xl bg-surface-muted pl-4 pr-2.5"
            >
              <AppText
                numberOfLines={1}
                className="flex-1 pr-2 text-label-lg font-bold tracking-tight text-foreground"
              >
                Where is it going?
              </AppText>
              <AppView center className="size-9 rounded-full bg-inverse">
                <Icon name="arrow.right" size={16} tone="inverse-foreground" weight="bold" />
              </AppView>
            </AppPressable>
          </AppView>
        </AppView>
      </AnimatedView>
    </AppView>
  );
}

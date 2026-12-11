import { AnimatedView } from '@/components/layout';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { DURATION, FadeIn, FadeOut } from '@/theme/motion';

export interface LocationOffBannerProps {
  reason: 'services-off' | 'permission';
  onPress: () => void;
}

const COPY = {
  'services-off': {
    title: 'Device location is off',
    subtitle: 'Turn it on to detect your pickup point automatically',
    action: 'Turn on',
  },
  permission: {
    title: 'Location access not allowed',
    subtitle: 'Allow access to detect your pickup point automatically',
    action: 'Allow',
  },
} as const;

export function LocationOffBanner({ reason, onPress }: LocationOffBannerProps) {
  const copy = COPY[reason];
  return (
    <AnimatedView
      entering={FadeIn.duration(DURATION.enter)}
      exiting={FadeOut.duration(DURATION.small)}
      className="mx-4 mt-3"
    >
      <AppPressable
        onPress={onPress}
        pressScale={0.98}
        accessibilityRole="button"
        accessibilityLabel={`${copy.title}. ${copy.subtitle}`}
        accessibilityHint={copy.action}
        className="flex-row items-center gap-3 rounded-2xl border border-warning/30 bg-warning-soft px-3.5 py-3"
      >
        <AppView center className="size-9 shrink-0 rounded-full bg-warning/15">
          <Icon name="location" size={18} tone="warning" />
        </AppView>
        <AppView className="flex-1">
          <AppText className="text-label-sm font-bold text-foreground">{copy.title}</AppText>
          <AppText className="mt-0.5 text-label-xs text-muted">{copy.subtitle}</AppText>
        </AppView>
        <AppView className="min-h-8 shrink-0 items-center justify-center rounded-full bg-inverse px-3.5 py-1.5">
          <AppText
            numberOfLines={1}
            className="text-label-sm font-semibold text-inverse-foreground"
          >
            {copy.action}
          </AppText>
        </AppView>
      </AppPressable>
    </AnimatedView>
  );
}

import { AnimatedView } from '@/components/layout/animated-view';
import { useAppSafeAreaInsets } from '@/components/layout/app-safe-area-view';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { useNetworkStatus } from '@/services/network';
import { DURATION, FadeIn, FadeOut } from '@/theme/motion';

export function OfflineBanner() {
  const { isOffline } = useNetworkStatus();
  const insets = useAppSafeAreaInsets();

  if (!isOffline) return null;

  return (
    <AnimatedView
      entering={FadeIn.duration(DURATION.enter)}
      exiting={FadeOut.duration(DURATION.small)}
      pointerEvents="none"
      accessibilityRole="alert"
      style={{ paddingTop: insets.top + 8 }}
      className="absolute inset-x-0 top-0 z-50 flex-row items-center justify-center gap-2 bg-danger px-4 pb-2"
    >
      <Icon name="exclamationmark.bubble.fill" size={14} tone="brand-foreground" />
      <AppText className="shrink text-label-xs font-semibold text-brand-foreground">
        No internet connection
      </AppText>
    </AnimatedView>
  );
}

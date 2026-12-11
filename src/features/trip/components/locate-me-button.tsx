import { AppSpinner } from '@/components/feedback';
import { AnimatedView } from '@/components/layout';
import { AppPressable, Icon } from '@/components/ui';
import { useAnimatedStyle, type SharedValue } from '@/theme/motion';

export interface LocateMeButtonProps {
  onPress: () => void;
  isLocating: boolean;
  bottomOffset: number;
  /** Follows a sheet: the button's bottom edge, animated on the UI thread (replaces bottomOffset). */
  animatedBottom?: SharedValue<number>;
}

export function LocateMeButton({
  onPress,
  isLocating,
  bottomOffset,
  animatedBottom,
}: LocateMeButtonProps) {
  const followStyle = useAnimatedStyle(() => ({
    bottom: (animatedBottom ? animatedBottom.get() : bottomOffset) + 16,
  }));
  return (
    <AnimatedView pointerEvents="box-none" style={followStyle} className="absolute right-4 z-[999]">
      <AppPressable
        onPress={onPress}
        disabled={isLocating}
        accessibilityRole="button"
        accessibilityLabel="Use my current location"
        accessibilityState={{ busy: isLocating }}
        style={{ opacity: isLocating ? 0.7 : 1 }}
        className="size-[52px] items-center justify-center rounded-full border border-border bg-surface shadow-locate"
      >
        {/* Icon only: the target glyph is understood without words (screen readers get the label). */}
        {isLocating ? <AppSpinner tone="brand" /> : <Icon name="scope" size={24} tone="brand" />}
      </AppPressable>
    </AnimatedView>
  );
}

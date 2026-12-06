import { AppSpinner } from '@/components/feedback';
import { AnimatedView } from '@/components/layout';
import { AppPressable, AppText, Icon } from '@/components/ui';
import { useAnimatedStyle, type SharedValue } from '@/theme/motion';

export interface LocateMeButtonProps {
  onPress: () => void;
  isLocating: boolean;
  bottomOffset: number;
  labelled?: boolean;
  /** Follows a sheet: the button's bottom edge, animated on the UI thread (replaces bottomOffset). */
  animatedBottom?: SharedValue<number>;
}

export function LocateMeButton({
  onPress,
  isLocating,
  bottomOffset,
  labelled = false,
  animatedBottom,
}: LocateMeButtonProps) {
  const followStyle = useAnimatedStyle(() => ({
    bottom: (animatedBottom ? animatedBottom.get() : bottomOffset) + 16,
  }));
  const icon = isLocating ? (
    <AppSpinner tone={labelled ? 'inverse-foreground' : 'brand'} />
  ) : (
    <Icon name="scope" size={labelled ? 18 : 24} tone={labelled ? 'inverse-foreground' : 'brand'} />
  );
  return (
    <AnimatedView pointerEvents="box-none" style={followStyle} className="absolute right-4 z-[999]">
      <AppPressable
        onPress={onPress}
        disabled={isLocating}
        accessibilityRole="button"
        accessibilityLabel="Use my current location"
        accessibilityState={{ busy: isLocating }}
        style={{ opacity: isLocating ? 0.7 : 1 }}
        className={
          labelled
            ? 'h-[46px] flex-row items-center gap-2 rounded-full bg-inverse px-4 shadow-locate'
            : 'size-[52px] items-center justify-center rounded-full border border-border bg-surface shadow-locate'
        }
      >
        {icon}
        {labelled ? (
          <AppText className="text-[14px] font-bold text-inverse-foreground">
            {isLocating ? 'Finding you…' : 'Use current location'}
          </AppText>
        ) : null}
      </AppPressable>
    </AnimatedView>
  );
}

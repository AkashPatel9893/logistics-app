import { AnimatedView } from '@/components/layout';
import { MapFab } from '@/components/ui';
import { useWindowDimensions } from '@/services/native/native';
import { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from '@/theme/motion';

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
  const { height: windowHeight } = useWindowDimensions();
  const fadeStart = windowHeight * 0.56;
  const fadeEnd = windowHeight * 0.66;

  const followStyle = useAnimatedStyle(() => {
    const pos = animatedBottom ? animatedBottom.get() : bottomOffset;
    return {
      bottom: Math.min(pos, fadeEnd) + 14,
      opacity: interpolate(pos, [fadeStart, fadeEnd], [1, 0], Extrapolation.CLAMP),
    };
  });

  return (
    <AnimatedView pointerEvents="box-none" style={followStyle} className="absolute right-4 z-20">
      <MapFab
        icon="scope"
        loading={isLocating}
        accessibilityLabel="Use my current location"
        onPress={onPress}
      />
    </AnimatedView>
  );
}

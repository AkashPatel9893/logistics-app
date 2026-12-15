import { Button, Host } from '@expo/ui/swift-ui';
import {
  buttonBorderShape,
  buttonStyle,
  controlSize,
  frame,
  labelStyle,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { useUniwind } from 'uniwind';

import { Platform } from '@/services/native/native';

import { AppPressable } from './app-pressable';
import { AppView } from './app-view';
import { Icon } from './icon';
import type {
  BackButtonControlSize,
  LiquidGlassBackButtonProps,
} from './liquid-glass-back-button.types';

export type { LiquidGlassBackButtonProps };

const TINT = { dark: '#F4F4F5', light: '#18181B' } as const;
const ICON_SIZE: Record<BackButtonControlSize, number> = {
  mini: 14,
  small: 16,
  regular: 18,
  large: 22,
  extraLarge: 26,
};

// SwiftUI Liquid Glass (`buttonStyle('glass')`) is only available on iOS 26+.
const SUPPORTS_LIQUID_GLASS = Number.parseInt(String(Platform.Version), 10) >= 26;

export function LiquidGlassBackButton({
  onPress,
  accessibilityLabel = 'Back',
  size = 54,
  controlSize: controlSizeProp = 'extraLarge',
}: LiquidGlassBackButtonProps) {
  const { theme } = useUniwind();
  const colorScheme = theme === 'dark' ? 'dark' : 'light';

  if (!SUPPORTS_LIQUID_GLASS) {
    return (
      <AppPressable
        onPress={onPress}
        accessibilityLabel={accessibilityLabel}
        pressScale={0.92}
        pressedClassName=""
        className="items-center justify-center overflow-hidden rounded-full"
        style={{ width: size, height: size }}
      >
        <AppView
          pointerEvents="none"
          className="absolute inset-0 rounded-full border border-border/60 bg-surface/85"
        />
        <AppView className="-ml-0.5">
          <Icon name="chevron.left" size={ICON_SIZE[controlSizeProp]} tone="foreground" />
        </AppView>
      </AppPressable>
    );
  }

  return (
    <Host alignment="center" colorScheme={colorScheme} style={{ width: size, height: size }}>
      <Button
        label={accessibilityLabel}
        systemImage="chevron.left"
        modifiers={[
          buttonStyle('glass'),
          controlSize(controlSizeProp),
          labelStyle('iconOnly'),
          buttonBorderShape('circle'),
          tint(colorScheme === 'dark' ? TINT.dark : TINT.light),
          frame({ width: size, height: size, alignment: 'center' }),
        ]}
        onPress={onPress}
      />
    </Host>
  );
}

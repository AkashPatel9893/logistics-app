import type { ComponentPropsWithRef } from 'react';
import { Text } from 'react-native';

import { cn } from '@/utils/cn';

export type TextVariant =
  'display' | 'title' | 'heading' | 'subtitle' | 'body' | 'caption' | 'muted' | 'code';

export interface AppTextProps extends ComponentPropsWithRef<typeof Text> {
  variant?: TextVariant;
  className?: string;
}

const VARIANT_CLASSES: Record<TextVariant, string> = {
  display: 'text-3xl font-black tracking-tight text-foreground',
  title: 'text-2xl font-extrabold tracking-tight text-foreground',
  heading: 'text-xl font-bold text-foreground',
  subtitle: 'text-base font-semibold text-foreground-emphasis',
  body: 'text-base font-normal text-foreground',
  caption: 'text-sm font-medium text-foreground-tertiary',
  muted: 'text-sm font-normal text-muted',
  code: 'rounded bg-surface-muted p-1 font-mono text-xs text-foreground-secondary',
};

const WEIGHT_FONT_MAP: Record<string, string> = {
  'font-black': 'PlusJakartaSans_800ExtraBold',
  'font-extrabold': 'PlusJakartaSans_800ExtraBold',
  'font-bold': 'PlusJakartaSans_700Bold',
  'font-semibold': 'PlusJakartaSans_600SemiBold',
  'font-medium': 'PlusJakartaSans_500Medium',
  'font-normal': 'PlusJakartaSans_400Regular',
};

export function resolveSansFontFamily(classes: string): string | undefined {
  if (/\bfont-mono\b/.test(classes)) return undefined;
  let fontFamily = 'PlusJakartaSans_400Regular';
  for (const token of classes.split(/\s+/)) {
    const mapped = WEIGHT_FONT_MAP[token];
    if (mapped) fontFamily = mapped;
  }
  return fontFamily;
}

export function AppText({ variant = 'body', className, style, ...props }: AppTextProps) {
  const mergedClasses = cn(VARIANT_CLASSES[variant], className);
  const fontFamily = variant === 'code' ? undefined : resolveSansFontFamily(mergedClasses);

  return (
    <Text
      className={mergedClasses}
      style={fontFamily ? [{ fontFamily, fontWeight: 'normal' }, style] : style}
      {...props}
    />
  );
}

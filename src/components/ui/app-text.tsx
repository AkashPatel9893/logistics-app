import type { ComponentPropsWithRef } from 'react';
import { Text, useWindowDimensions } from 'react-native';

import { TYPE_SCALE, type TypeStyle } from '@/theme/typography';
import { cn } from '@/utils/cn';

export type TextVariant =
  'display' | 'title' | 'heading' | 'subtitle' | 'body' | 'caption' | 'muted' | 'code';

export interface AppTextProps extends ComponentPropsWithRef<typeof Text> {
  variant?: TextVariant;
  className?: string;
}

const VARIANT_CLASSES: Record<TextVariant, string> = {
  display: 'text-heading-md font-bold tracking-tight text-foreground',
  title: 'text-heading-sm font-bold tracking-tight text-foreground',
  heading: 'text-heading-xs font-bold text-foreground',
  subtitle: 'text-label-md font-semibold text-foreground-emphasis',
  body: 'text-paragraph-md font-normal text-foreground',
  caption: 'text-label-sm font-medium text-foreground-tertiary',
  muted: 'text-paragraph-sm font-normal text-muted',
  code: 'rounded bg-surface-muted p-1 font-mono text-label-xs text-foreground-secondary',
};

const WEIGHT_FONT_MAP: Record<string, string> = {
  'font-black': 'PlusJakartaSans_800ExtraBold',
  'font-extrabold': 'PlusJakartaSans_800ExtraBold',
  'font-bold': 'PlusJakartaSans_700Bold',
  'font-semibold': 'PlusJakartaSans_600SemiBold',
  'font-medium': 'PlusJakartaSans_500Medium',
  'font-normal': 'PlusJakartaSans_400Regular',
};

/**
 * Text follows the phone's text size setting, like Uber: bigger or smaller, but only within
 * 85%–120% of the design, so very large or very small settings can't break a layout.
 * React Native caps growth itself (maxFontSizeMultiplier); for shrinking it has no limit, so
 * below 85% we turn its scaling off and set 85% of the class's size and line height ourselves.
 */
export const MIN_FONT_SCALE = 0.85;
export const MAX_FONT_SCALE = 1.2;

/** The size and line height a class list sets (`text-label-md`), or null when it sets none. */
export function classTypeStyle(classes: string): { size: number; lineHeight: number } | null {
  let found: { size: number; lineHeight: number } | null = null;
  for (const token of classes.split(/\s+/)) {
    const name = token.startsWith('text-') ? token.slice(5) : '';
    if (name in TYPE_SCALE) found = TYPE_SCALE[name as TypeStyle];
  }
  return found;
}

/** Scaling props, plus a size override when the phone's setting is below the lower limit. */
export function useFontScaleLimits(classes: string) {
  const { fontScale } = useWindowDimensions();
  if (fontScale >= MIN_FONT_SCALE) {
    return { props: { maxFontSizeMultiplier: MAX_FONT_SCALE }, style: null };
  }
  const type = classTypeStyle(classes);
  return {
    props: { allowFontScaling: false },
    style: type
      ? { fontSize: type.size * MIN_FONT_SCALE, lineHeight: type.lineHeight * MIN_FONT_SCALE }
      : null,
  };
}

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
  const scale = useFontScaleLimits(mergedClasses);

  return (
    <Text
      {...scale.props}
      className={mergedClasses}
      style={[fontFamily ? { fontFamily, fontWeight: 'normal' } : null, scale.style, style]}
      {...props}
    />
  );
}

import type { ComponentPropsWithRef } from 'react';
import { Platform, Text, useWindowDimensions } from 'react-native';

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
 * Outside that range we turn React Native's scaling off and scale both fontSize and lineHeight
 * ourselves. That enforces the 85% floor (RN has no minFontSizeMultiplier) AND works around
 * RN 0.88 Android Fabric's TextAttributeProps bug where lineHeight/letterSpacing scale by the
 * raw system fontScale instead of maxFontSizeMultiplier, causing giant line gaps at max font size.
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

export interface FontScaleOptions {
  maxScale?: number | null;
  allowFontScaling?: boolean;
}

/** Scaling props, plus an explicit size/lineHeight override whenever the phone's setting is out of bounds. */
export function useFontScaleLimits(classes: string, options?: FontScaleOptions) {
  const { fontScale } = useWindowDimensions();
  if (options?.allowFontScaling === false) {
    return { props: { allowFontScaling: false as const }, style: null };
  }
  const maxScale =
    options?.maxScale !== undefined && options.maxScale !== null && options.maxScale >= 1
      ? options.maxScale
      : MAX_FONT_SCALE;
  if (fontScale >= MIN_FONT_SCALE && fontScale <= maxScale) {
    return { props: { maxFontSizeMultiplier: maxScale }, style: null };
  }
  const clamped = fontScale < MIN_FONT_SCALE ? MIN_FONT_SCALE : maxScale;
  const type = classTypeStyle(classes);
  return {
    props: { allowFontScaling: false as const },
    style: type ? { fontSize: type.size * clamped, lineHeight: type.lineHeight * clamped } : null,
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

const SIZE_CLASS_RE =
  /^(?:text-(?:\[[\d.]+px\]|(?:display|heading|label|paragraph)-[a-z]+|xs|sm|base|lg|xl|[2-9]xl)(?:\/[\w[\].-]+)?|leading[-].+)$/;

/**
 * The class list without font-size / line-height classes. Used when the size is capped: with both
 * the class and the capped style on a Text, Android measured the class size but drew the capped
 * one, so wrapped lines were cut off (e.g. button labels at 200% system text).
 */
export function stripTypeSizeClasses(classes: string): string {
  return classes
    .split(/\s+/)
    .filter((token) => token && !SIZE_CLASS_RE.test(token))
    .join(' ');
}

const ANDROID_TEXT_RESET = Platform.OS === 'android' ? { includeFontPadding: false } : null;

export function AppText({
  variant = 'body',
  className,
  style,
  maxFontSizeMultiplier,
  allowFontScaling,
  ...props
}: AppTextProps) {
  const mergedClasses = cn(VARIANT_CLASSES[variant], className);
  const fontFamily = variant === 'code' ? undefined : resolveSansFontFamily(mergedClasses);
  const scale = useFontScaleLimits(mergedClasses, {
    maxScale: maxFontSizeMultiplier,
    allowFontScaling,
  });

  const textClasses = scale.style ? stripTypeSizeClasses(mergedClasses) : mergedClasses;

  return (
    <Text
      {...props}
      {...scale.props}
      className={textClasses}
      style={[
        ANDROID_TEXT_RESET,
        fontFamily ? { fontFamily, fontWeight: 'normal' } : null,
        scale.style,
        style,
      ]}
    />
  );
}

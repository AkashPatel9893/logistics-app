import { useUniwind } from 'uniwind';

import { DarkTheme, DefaultTheme, type Theme } from '@/services/navigation';

import { useThemeColors } from './use-theme-color';

export { MAP_MARKER_PALETTE, THEME_PALETTE } from './colors';
export { DARK_MAP_STYLE, LIGHT_MAP_STYLE } from './map-style';
export { TYPE_SCALE, type TypeStyle } from './typography';

export function useThemeConfig(): Theme {
  const { theme } = useUniwind();
  const [brand, background, surface, foreground, border] = useThemeColors([
    'brand',
    'background',
    'surface',
    'foreground',
    'border',
  ] as const);

  const base = theme === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: brand,
      background,
      card: surface,
      text: foreground,
      border,
      notification: brand,
    },
  };
}

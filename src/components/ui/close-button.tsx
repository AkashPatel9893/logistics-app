import { Path, Rect, Svg } from '@/components/media/app-svg';
import { useThemeColor, type ThemeColor } from '@/theme/use-theme-color';
import { cn } from '@/utils/cn';

import { AppPressable } from './app-pressable';

/** A plain thin ×, drawn (the icon font only has an ×-in-a-circle). */
export function XMarkIcon({
  size = 20,
  tone = 'foreground',
}: {
  size?: number;
  tone?: ThemeColor;
}) {
  const color = useThemeColor(tone);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6 6 L18 18 M18 6 L6 18" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

/** A clean Lucide-style dustbin / trash icon for delete actions (not in the bundled icon font). */
export function TrashIcon({ size = 18, tone = 'danger' }: { size?: number; tone?: ThemeColor }) {
  const color = useThemeColor(tone);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M10 11v6M14 11v6"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** A crisp Lucide-style QR code scanner icon for UPI Scan and Pay (not in the bundled icon font). */
export function QrScanIcon({ size = 20, tone = 'brand' }: { size?: number; tone?: ThemeColor }) {
  const color = useThemeColor(tone);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Rect x={7} y={7} width={3.5} height={3.5} rx={0.6} fill={color} />
      <Rect x={13.5} y={7} width={3.5} height={3.5} rx={0.6} fill={color} />
      <Rect x={7} y={13.5} width={3.5} height={3.5} rx={0.6} fill={color} />
      <Path
        d="M14 14h3v3h-3z"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * The one close (×) button, in three sizes by where it sits:
 * - `plain`: a screen header or a row action. 44 pt target, bare 22 pt ×, grey circle on press.
 *   Same size as the back chevron.
 * - `filled`: a sheet header or over content. 36 pt grey circle with a 16 pt ×.
 * - `clear`: inside a text field. 20 pt grey circle with a white ×, like iOS search.
 */
export interface CloseButtonProps {
  onPress: () => void;
  variant?: 'plain' | 'filled' | 'clear';
  /** For screen readers; defaults to "Close". */
  label?: string;
  tone?: ThemeColor;
  className?: string;
}

export function CloseButton({
  onPress,
  variant = 'plain',
  label = 'Close',
  tone,
  className,
}: CloseButtonProps) {
  if (variant === 'clear') {
    return (
      <AppPressable
        onPress={onPress}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={label}
        className={cn('size-5 items-center justify-center rounded-full bg-icon-subtle', className)}
      >
        <XMarkIcon size={12} tone="surface" />
      </AppPressable>
    );
  }
  const filled = variant === 'filled';
  return (
    <AppPressable
      onPress={onPress}
      hitSlop={filled ? 8 : 4}
      pressScale={0.92}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={cn(
        'items-center justify-center rounded-full',
        filled ? 'size-9 bg-surface-muted active:opacity-70' : 'size-11 active:bg-surface-muted',
        className,
      )}
    >
      <XMarkIcon size={filled ? 16 : 22} tone={tone ?? 'foreground'} />
    </AppPressable>
  );
}

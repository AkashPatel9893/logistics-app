import type { ReactNode } from 'react';

import {
  AppPressable,
  AppText,
  AppView,
  Divider,
  IconBadge,
  RadioIndicator,
  type IconName,
} from '@/components/ui';
import type { ThemeColor } from '@/theme/use-theme-color';
import { cn } from '@/utils/cn';

export interface MethodRowProps {
  title: string;
  subtitle: string;
  icon?: IconName;
  /** A letter tile instead of an icon (banks and wallets have no glyph of their own). */
  letter?: string;
  tone?: ThemeColor;
  tint?: string;
  selected: boolean;
  disabled?: boolean;
  isLast?: boolean;
  onPress: () => void;
  /** Shown under the row while it is selected (the UPI ID field). */
  children?: ReactNode;
}

/** One payment method: badge, title and hint, and a radio, in the Uber list style of Pay with. */
export function MethodRow({
  title,
  subtitle,
  icon,
  letter,
  tone = 'foreground',
  tint = 'bg-surface-muted',
  selected,
  disabled = false,
  isLast = false,
  onPress,
  children,
}: MethodRowProps) {
  return (
    <AppView className={cn(disabled && 'opacity-50')}>
      <AppPressable
        onPress={onPress}
        disabled={disabled}
        dimOnDisabled={false}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected, disabled }}
        accessibilityLabel={`${title}. ${subtitle}`}
        className="flex-row items-center"
      >
        {letter ? (
          <AppView center className={cn('mr-4 size-11 shrink-0 rounded-xl', tint)}>
            <AppText
              maxFontSizeMultiplier={1.1}
              className="text-label-md font-bold text-foreground"
            >
              {letter}
            </AppText>
          </AppView>
        ) : (
          <IconBadge
            name={icon ?? 'wallet'}
            tone={tone}
            iconSize={20}
            className={cn('mr-4 size-11 shrink-0 rounded-xl', tint)}
          />
        )}
        <AppView row className="flex-1 items-center py-4">
          <AppView className="flex-1 pr-3">
            <AppText className="text-label-md font-medium text-foreground">{title}</AppText>
            <AppText className="mt-0.5 text-label-sm text-muted">{subtitle}</AppText>
          </AppView>
          {disabled ? null : <RadioIndicator selected={selected} />}
        </AppView>
      </AppPressable>
      {selected && children ? <AppView className="pb-4 pl-[60px]">{children}</AppView> : null}
      {!isLast ? <Divider className="ml-[60px]" /> : null}
    </AppView>
  );
}

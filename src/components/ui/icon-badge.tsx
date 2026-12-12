import type { ThemeColor } from '@/theme/use-theme-color';
import { cn } from '@/utils/cn';

import { AppView } from './app-view';
import { Icon, type IconName } from './icon';

export type IconBadgeSize = 'sm' | 'md' | 'lg';
export type IconBadgeShape = 'circle' | 'rounded';

export interface IconBadgeProps {
  name: IconName;
  tone?: ThemeColor;
  iconSize?: number;
  size?: IconBadgeSize;
  shape?: IconBadgeShape;
  className?: string;
}

const SIZE_CLASSES: Record<IconBadgeSize, string> = {
  sm: 'size-9',
  md: 'size-10',
  lg: 'size-11',
};

const SHAPE_CLASSES: Record<IconBadgeShape, string> = {
  circle: 'rounded-full',
  rounded: 'rounded-xl',
};

export function IconBadge({
  name,
  tone = 'icon',
  iconSize = 18,
  size = 'md',
  shape = 'circle',
  className,
}: IconBadgeProps) {
  return (
    <AppView
      center
      className={cn(SIZE_CLASSES[size], SHAPE_CLASSES[shape], 'bg-surface-muted', className)}
    >
      <Icon name={name} size={iconSize} tone={tone} />
    </AppView>
  );
}

import type { ThemeColor } from '@/theme/use-theme-color';
import { cn } from '@/utils/cn';

import { AppView } from './app-view';
import { Icon, type IconName } from './icon';

export interface IconBadgeProps {
  name: IconName;
  tone?: ThemeColor;
  iconSize?: number;
  className?: string;
}

export function IconBadge({ name, tone = 'icon', iconSize = 18, className }: IconBadgeProps) {
  return (
    <AppView center className={cn('size-10 rounded-full bg-surface-muted', className)}>
      <Icon name={name} size={iconSize} tone={tone} />
    </AppView>
  );
}

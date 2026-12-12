import { AppSpinner } from '@/components/feedback/app-spinner';
import { cn } from '@/utils/cn';

import { AppPressable, type AppPressableProps } from './app-pressable';
import { Icon, type IconName } from './icon';

export interface MapFabProps extends Omit<AppPressableProps, 'children'> {
  icon: IconName;
  active?: boolean;
  loading?: boolean;
}

/**
 * Standard floating circular map control (recenter, locate me, follow driver): 44 pt white circle
 * with a hairline border and search shadow; switches to Ryno's orange accent when active/locating.
 */
export function MapFab({
  icon,
  active = false,
  loading = false,
  disabled = false,
  className,
  ...props
}: MapFabProps) {
  return (
    <AppPressable
      disabled={disabled || loading}
      dimOnDisabled={false}
      pressScale={0.92}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityState={{ selected: active, busy: loading }}
      className={cn(
        'size-11 items-center justify-center rounded-full border shadow-search',
        active ? 'border-brand bg-brand' : 'border-border/60 bg-surface active:bg-surface-muted',
        className,
      )}
      {...props}
    >
      {loading ? (
        <AppSpinner tone={active ? 'brand-foreground' : 'brand'} />
      ) : (
        <Icon name={icon} size={20} tone={active ? 'brand-foreground' : 'foreground'} />
      )}
    </AppPressable>
  );
}

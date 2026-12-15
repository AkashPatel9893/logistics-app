import { cn } from '@/utils/cn';

import { AppText, type AppTextProps } from './app-text';

export function SectionLabel({ className, ...props }: Omit<AppTextProps, 'variant'>) {
  return (
    <AppText
      accessibilityRole="header"
      className={cn('mb-3 text-label-sm font-semibold text-muted', className)}
      {...props}
    />
  );
}

import { useState } from 'react';

import { cn } from '@/utils/cn';

import { AppImage } from './app-image';
import { AppText } from '@/components/ui/app-text';
import { AppView } from '@/components/ui/app-view';

export interface AvatarProps {
  name?: string;
  source?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZES = {
  sm: { box: 'size-8', text: 'text-label-xs' },
  md: { box: 'size-10', text: 'text-label-sm' },
  lg: { box: 'size-14', text: 'text-label-md' },
  xl: { box: 'size-20', text: 'text-heading-xs' },
} as const;

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function Avatar({ name = '', source, size = 'md', className }: AvatarProps) {
  const sizeClasses = SIZES[size];
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const canShowImage = Boolean(source && failedSource !== source);

  if (canShowImage && source) {
    return (
      <AppView
        className={cn(
          'overflow-hidden rounded-full border border-divider bg-border',
          sizeClasses.box,
          className,
        )}
      >
        <AppImage
          source={source}
          className="size-full"
          contentFit="cover"
          onError={() => setFailedSource(source)}
        />
      </AppView>
    );
  }

  return (
    <AppView
      center
      accessibilityLabel={name || undefined}
      className={cn(
        'overflow-hidden rounded-full border border-avatar-border bg-avatar',
        sizeClasses.box,
        className,
      )}
    >
      <AppText
        numberOfLines={1}
        maxFontSizeMultiplier={1.05}
        className={cn('text-center font-bold text-avatar-foreground', sizeClasses.text)}
      >
        {getInitials(name) || '?'}
      </AppText>
    </AppView>
  );
}

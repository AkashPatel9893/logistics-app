import { PinGlyph } from '@/components/media/map-pin';
import { AppText, AppView } from '@/components/ui';
import { cn } from '@/utils/cn';

export type StopBadgeKind = 'pickup' | 'stop' | 'drop' | 'final';

export interface StopBadgeProps {
  kind: StopBadgeKind;
  number?: number;
  className?: string;
}

export function StopBadge({ kind, number, className }: StopBadgeProps) {
  if (kind === 'stop') {
    return (
      <AppView center className={cn('size-7', className)}>
        <AppView center className="size-[22px] rounded-full bg-brand">
          <AppText
            allowFontScaling={false}
            className="text-label-xs font-bold text-brand-foreground"
          >
            {number}
          </AppText>
        </AppView>
      </AppView>
    );
  }

  // Same marker as on the map: green dot for pickup, dark square for the drop.
  return (
    <AppView center className={cn('size-7', className)}>
      <PinGlyph kind={kind === 'pickup' ? 'pickup' : 'drop'} size={24} />
    </AppView>
  );
}

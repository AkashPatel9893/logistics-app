import { AnimatedView } from '@/components/layout';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import type { DisplayAddress } from '@/features/trip';
import { enterFromBelow } from '@/theme/motion';

const MAX_ROWS = 3;

export interface RecentActivityProps {
  recentDrops: DisplayAddress[];
  onSelectDrop: (drop: DisplayAddress) => void;
}

/** Recent drops as quick rows under the booking card: one tap starts a trip to that place. */
export function RecentActivity({ recentDrops, onSelectDrop }: RecentActivityProps) {
  if (recentDrops.length === 0) return null;
  const rows = recentDrops.slice(0, MAX_ROWS);

  return (
    <AppView className="mt-3 px-4">
      {rows.map((drop, index) => (
        <AnimatedView key={drop.id} entering={enterFromBelow(index + 1)}>
          <AppPressable
            onPress={() => onSelectDrop(drop)}
            pressScale={0.98}
            accessibilityRole="button"
            accessibilityLabel={`Send to ${drop.name}${drop.address ? `, ${drop.address}` : ''}`}
            className="flex-row items-center py-2.5 pl-1 pr-2"
          >
            <AppView center className="mr-3.5 size-10 rounded-full bg-surface-muted">
              <Icon name="clock" size={17} tone="foreground" />
            </AppView>
            <AppView
              className={
                index < rows.length - 1
                  ? 'flex-1 border-b border-border/70 pb-2.5 pt-0.5'
                  : 'flex-1 pt-0.5'
              }
            >
              <AppText numberOfLines={1} className="text-label-md font-semibold text-foreground">
                {drop.name}
              </AppText>
              {drop.address ? (
                <AppText numberOfLines={1} className="mt-0.5 text-label-xs text-muted">
                  {drop.address}
                </AppText>
              ) : null}
            </AppView>
          </AppPressable>
        </AnimatedView>
      ))}
    </AppView>
  );
}

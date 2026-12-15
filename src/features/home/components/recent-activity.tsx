import { AnimatedView } from '@/components/layout';
import { AppPressable, AppText, AppView, Divider, IconBadge } from '@/components/ui';
import type { DisplayAddress } from '@/features/trip';
import { useTranslation } from '@/lib/i18n';
import { enterFromBelow } from '@/theme/motion';

const MAX_ROWS = 3;

export interface RecentActivityProps {
  recentDrops: DisplayAddress[];
  onSelectDrop: (drop: DisplayAddress) => void;
}

/** Recent drops as quick rows under the booking card: one tap starts a trip to that place. */
export function RecentActivity({ recentDrops, onSelectDrop }: RecentActivityProps) {
  const { t } = useTranslation();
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
            accessibilityLabel={t('a11y.sendTo', {
              place: `${drop.name}${drop.address ? `, ${drop.address}` : ''}`,
            })}
            className="flex-row items-center py-3 pl-1.5 pr-2"
          >
            <IconBadge
              name="clock"
              size="md"
              shape="circle"
              iconSize={17}
              tone="foreground"
              className="mr-3.5"
            />
            <AppView className="flex-1">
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
          {index < rows.length - 1 ? <Divider insetClassName="ml-[60px] mr-2" /> : null}
        </AnimatedView>
      ))}
    </AppView>
  );
}

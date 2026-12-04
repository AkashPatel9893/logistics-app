import { AnimatedView, AppPressable, AppScrollView, AppText, AppView, Icon } from '@/components/ui';
import type { DisplayAddress } from '@/features/trip/hooks/use-address-search';
import { enterFromBelow } from '@/lib/motion';

export interface RecentActivityProps {
  recentDrops: DisplayAddress[];
  onSelectDrop: (drop: DisplayAddress) => void;
}

/** Recent drops to send to again. "How it works" is a one-time sheet now (HowItWorksSheet). */
export function RecentActivity({ recentDrops, onSelectDrop }: RecentActivityProps) {
  if (recentDrops.length === 0) return null;

  return (
    <AppView className="mt-7">
      <AppText
        accessibilityRole="header"
        className="mb-3.5 px-5 text-[20px] font-bold text-foreground"
      >
        Send again
      </AppText>
      <AppScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2.5 px-5"
      >
        {recentDrops.map((drop, index) => (
          <AnimatedView key={drop.id} entering={enterFromBelow(index)}>
            <AppPressable
              onPress={() => onSelectDrop(drop)}
              pressScale={0.97}
              accessibilityLabel={`Send to ${drop.name}`}
              className="w-[176px] rounded-[22px] border border-border/70 bg-surface p-3.5"
            >
              <AppView row className="mb-2.5 items-center justify-between">
                <AppView center className="size-9 rounded-[12px] bg-brand-soft">
                  <Icon name="mappin" size={16} tone="brand" />
                </AppView>
                <Icon name="arrow.right" size={14} tone="icon-subtle" />
              </AppView>
              <AppText numberOfLines={1} className="text-[14px] font-bold text-foreground">
                {drop.name}
              </AppText>
              {drop.address ? (
                <AppText numberOfLines={1} className="mt-0.5 text-[12px] text-muted">
                  {drop.address}
                </AppText>
              ) : null}
            </AppPressable>
          </AnimatedView>
        ))}
      </AppScrollView>
    </AppView>
  );
}

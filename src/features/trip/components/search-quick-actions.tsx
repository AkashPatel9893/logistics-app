import { AppSpinner, EmptyState } from '@/components/feedback';
import { AppScrollView } from '@/components/layout';
import { AppPressable, AppText, AppView, Icon, type IconName } from '@/components/ui';
import { cn } from '@/utils/cn';

export interface QuickAction {
  key: string;
  icon: IconName;
  title: string;
  subtitle: string;
  onPress: () => void;
  isActive?: boolean;
  isBusy?: boolean;
  highlight?: boolean;
  /** Shorter label for the chip; falls back to title. */
  chipTitle?: string;
}

/** Shortcuts as a row of chips under the route box (current location, saved, map). */
export function SearchQuickActions({ actions }: { actions: QuickAction[] }) {
  return (
    <AppScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerClassName="gap-2 px-4 pb-3"
    >
      {actions.map((action) => {
        const isOn = action.isActive || action.highlight;
        return (
          <AppPressable
            key={action.key}
            onPress={action.onPress}
            disabled={action.isBusy}
            pressScale={0.96}
            accessibilityRole="button"
            accessibilityLabel={`${action.title}. ${action.subtitle}`}
            accessibilityState={{ selected: action.isActive, busy: action.isBusy }}
            className={cn(
              'h-10 flex-row items-center rounded-full border px-3.5',
              isOn ? 'border-inverse bg-inverse' : 'border-border bg-surface',
            )}
          >
            {action.isBusy ? (
              <AppSpinner tone={isOn ? 'inverse-foreground' : 'foreground'} />
            ) : (
              <Icon
                name={action.icon}
                size={16}
                tone={isOn ? 'inverse-foreground' : 'foreground'}
              />
            )}
            <AppText
              className={cn(
                'ml-2 text-[14px] font-semibold',
                isOn ? 'text-inverse-foreground' : 'text-foreground',
              )}
            >
              {action.chipTitle ?? action.title}
            </AppText>
          </AppPressable>
        );
      })}
    </AppScrollView>
  );
}

/** "Set location on map" as the last row of the list, for when nothing in it is right. */
export function SetOnMapRow({ onPress }: { onPress: () => void }) {
  return (
    <AppPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Set location on map"
      className="mx-4 mt-2 flex-row items-center py-3 active:opacity-70"
    >
      <AppView center className="mr-3 size-10 rounded-full bg-surface-muted">
        <Icon name="mappin" size={18} tone="foreground" />
      </AppView>
      <AppText className="flex-1 text-[16px] font-semibold text-foreground">
        Set location on map
      </AppText>
      <Icon name="chevron.right" size={16} tone="icon-subtle" />
    </AppPressable>
  );
}

export function SearchEmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <AppView className="flex-1 justify-center pb-14 pt-6">
      <EmptyState illustration="search" compact title={title} subtitle={hint} />
    </AppView>
  );
}

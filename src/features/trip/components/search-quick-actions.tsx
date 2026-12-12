import { EmptyState } from '@/components/feedback';
import { AppScrollView } from '@/components/layout';
import {
  AppPressable,
  AppText,
  AppView,
  ChoiceChip,
  Icon,
  IconBadge,
  type IconName,
} from '@/components/ui';
import { useTranslation } from '@/lib/i18n';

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
      {actions.map((action) => (
        <ChoiceChip
          key={action.key}
          label={action.chipTitle ?? action.title}
          icon={action.icon}
          selected={Boolean(action.isActive || action.highlight)}
          loading={Boolean(action.isBusy)}
          accessibilityLabel={`${action.title}. ${action.subtitle}`}
          onPress={action.onPress}
        />
      ))}
    </AppScrollView>
  );
}

/** "Set location on map" as the last row of the list, aligned with LocationListItem's leading rail. */
export function SetOnMapRow({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <AppPressable
      onPress={onPress}
      pressScale={0.99}
      accessibilityRole="button"
      accessibilityLabel={t('place.setOnMap')}
      className="mx-1 mt-2 flex-row items-center px-3 py-3 active:opacity-70"
    >
      <AppView center className="mr-3 w-14">
        <IconBadge name="mappin" size="md" shape="circle" iconSize={18} tone="foreground" />
      </AppView>
      <AppText className="flex-1 pr-2 text-label-md font-semibold text-foreground">
        {t('place.setOnMap')}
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

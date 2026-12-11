import { useEffect } from 'react';

import { AnimatedView } from './animated-view';
import { useAppSafeAreaInsets } from './app-safe-area-view';
import { AppPressable } from '@/components/ui/app-pressable';
import { AppText } from '@/components/ui/app-text';
import { AppView } from '@/components/ui/app-view';
import { Icon, type IconName } from '@/components/ui/icon';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { cn } from '@/utils/cn';
import {
  DURATION,
  ENTER_EASE_OUT,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from '@/theme/motion';

export type TabName = 'home' | 'orders' | 'account';

interface TabConfig {
  name: TabName;
  labelKey: TranslationKey;
  icon: IconName;
  activeIcon: IconName;
}

const TABS: readonly TabConfig[] = [
  {
    name: 'home',
    labelKey: 'tabs.home',
    icon: 'house',
    activeIcon: 'house.fill',
  },
  {
    name: 'orders',
    labelKey: 'tabs.orders',
    icon: 'box.truck',
    activeIcon: 'box.truck',
  },
  {
    name: 'account',
    labelKey: 'tabs.account',
    icon: 'person.fill',
    activeIcon: 'person.fill',
  },
];

/** The bar's own height, above the home-indicator inset. */
const BAR_HEIGHT = 60;
/** Kept in the inset so screens (and the active-rides dock's slack) keep the same spacing. */
const DOCK_GAP = 8;

function useBarBottomInset() {
  const insets = useAppSafeAreaInsets();
  return insets.bottom;
}

/** How much a tab screen's content must leave clear at the bottom for the bar. */
export function useFloatingTabBarInset() {
  return useBarBottomInset() + BAR_HEIGHT + DOCK_GAP;
}

interface TabButtonProps {
  tab: TabConfig;
  label: string;
  isActive: boolean;
  onPress: () => void;
}

function TabButton({ tab, label, isActive, onPress }: TabButtonProps) {
  const reducedMotion = useReducedMotion();
  const iconScale = useSharedValue(1);

  // A small pop on the icon when the tab becomes active.
  useEffect(() => {
    if (!isActive || reducedMotion) return;
    iconScale.set(1.14);
    iconScale.set(withTiming(1, { duration: DURATION.enter, easing: ENTER_EASE_OUT }));
  }, [isActive, reducedMotion, iconScale]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.get() }],
  }));

  return (
    <AppPressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isActive }}
      pressScale={0.92}
      className="h-full flex-1 items-center justify-center"
    >
      <AnimatedView
        style={iconStyle}
        className={cn(
          'items-center justify-center rounded-full px-4 py-1',
          isActive && 'bg-brand-soft',
        )}
      >
        <Icon
          name={isActive ? tab.activeIcon : tab.icon}
          size={21}
          tone={isActive ? 'brand' : 'muted'}
        />
      </AnimatedView>
      <AppText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        className={cn(
          'mt-0.5 text-label-xs',
          isActive ? 'font-bold text-brand' : 'font-medium text-muted',
        )}
      >
        {label}
      </AppText>
    </AppPressable>
  );
}

export interface FloatingTabBarProps {
  activeTab: TabName;
  onTabChange: (tab: TabName) => void;
}

/**
 * The tab bar: docked to the screen bottom across the full width, a hairline on top, each tab an
 * icon over its label. The active tab is drawn in the foreground colour, the rest muted.
 */
export function FloatingTabBar({ activeTab, onTabChange }: FloatingTabBarProps) {
  const bottomInset = useBarBottomInset();
  const { t } = useTranslation();

  return (
    <AppView
      accessibilityRole="tablist"
      className="absolute inset-x-0 bottom-0 z-30 border-t border-divider bg-surface"
      style={{ paddingBottom: bottomInset }}
    >
      <AppView row className="items-stretch" style={{ minHeight: BAR_HEIGHT }}>
        {TABS.map((tab) => (
          <TabButton
            key={tab.name}
            tab={tab}
            label={t(tab.labelKey)}
            isActive={activeTab === tab.name}
            onPress={() => onTabChange(tab.name)}
          />
        ))}
      </AppView>
    </AppView>
  );
}

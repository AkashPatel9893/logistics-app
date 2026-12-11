import { AppPressable, AppText, AppView, Icon, IconBadge, type IconName } from '@/components/ui';
import type { ThemeColor } from '@/theme/use-theme-color';
import { cn } from '@/utils/cn';

/** One of the three shortcut tiles under the name (Help, Wallet, Saved): icon over label on grey. */
export function AccountTile({
  icon,
  label,
  badge,
  subtitle,
  onPress,
}: {
  icon: IconName;
  label: string;
  badge?: string;
  subtitle?: string;
  onPress: () => void;
}) {
  const extraLabel = subtitle ?? badge;
  return (
    <AppPressable
      onPress={onPress}
      pressScale={0.97}
      accessibilityRole="button"
      accessibilityLabel={extraLabel ? `${label}, ${extraLabel}` : label}
      className="min-h-[88px] flex-1 items-center justify-center gap-1.5 rounded-2xl border border-border/60 bg-surface px-2 py-3 shadow-card-subtle active:opacity-80"
    >
      <Icon name={icon} size={24} tone="brand" />
      <AppText numberOfLines={1} className="text-label-sm font-semibold text-foreground">
        {label}
      </AppText>
      {subtitle ? (
        <AppText
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          className="text-label-xs font-semibold tabular-nums text-brand-strong"
        >
          {subtitle}
        </AppText>
      ) : null}
      {badge ? (
        <AppView className="absolute right-2 top-2 min-h-6 min-w-6 items-center justify-center rounded-full bg-brand px-1.5">
          <AppText
            maxFontSizeMultiplier={1.1}
            className="text-label-xs font-bold tabular-nums text-brand-foreground"
          >
            {badge}
          </AppText>
        </AppView>
      ) : null}
    </AppPressable>
  );
}

/** A wide card with a title, a line of copy and a round icon on the right. */
export function AccountPromoCard({
  title,
  subtitle,
  icon,
  tone,
  tint,
  onPress,
}: {
  title: string;
  subtitle: string;
  icon: IconName;
  tone: ThemeColor;
  tint: string;
  onPress: () => void;
}) {
  return (
    <AppPressable
      onPress={onPress}
      pressScale={0.98}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      className="min-h-[104px] flex-row items-center rounded-3xl border border-border/60 bg-surface py-4 pl-5 pr-4 shadow-card-subtle"
    >
      <AppView className="flex-1 pr-3">
        <AppText className="text-label-lg font-bold text-foreground">{title}</AppText>
        <AppText className="mt-1 text-paragraph-sm text-muted">{subtitle}</AppText>
      </AppView>
      <IconBadge
        name={icon}
        tone={tone}
        iconSize={28}
        className={cn('size-[64px] rounded-full', tint)}
      />
    </AppPressable>
  );
}

/** "Log out" in red at the bottom of the page: icon and label, no card or divider. */
export function LogoutRow({ label = 'Log out', onPress }: { label?: string; onPress: () => void }) {
  return (
    <AppPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="-mx-2 min-h-[56px] flex-row items-center rounded-2xl px-2 py-2.5 active:bg-surface-muted"
    >
      <AppView className="mr-3 w-8 items-center">
        <Icon name="lock.fill" size={20} tone="danger" />
      </AppView>
      <AppText className="flex-1 text-label-md font-medium text-danger">{label}</AppText>
    </AppPressable>
  );
}

/** Settings entry row under Account: gear icon, label/subtitle, active language pill and chevron. */
export function AccountSettingsRow({
  label,
  subtitle,
  currentLanguage,
  onPress,
}: {
  label: string;
  subtitle: string;
  currentLanguage: string;
  onPress: () => void;
}) {
  return (
    <AppPressable
      onPress={onPress}
      pressScale={0.99}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${currentLanguage}`}
      className="flex-row items-center rounded-3xl border border-border/60 bg-surface px-4 py-3.5 shadow-card-subtle active:bg-surface-muted/60"
    >
      <IconBadge
        name="settings"
        tone="brand"
        iconSize={20}
        className="mr-3.5 size-10 shrink-0 rounded-full bg-brand-soft"
      />
      <AppView className="min-w-0 flex-1 pr-2">
        <AppText className="text-label-md font-semibold text-foreground">{label}</AppText>
        <AppText numberOfLines={1} className="mt-0.5 text-label-xs text-muted">
          {subtitle}
        </AppText>
      </AppView>
      <AppView className="mr-2 rounded-full bg-brand-soft px-3 py-1">
        <AppText className="text-label-xs font-bold text-brand-strong">{currentLanguage}</AppText>
      </AppView>
      <Icon name="chevron.right" size={16} tone="icon-subtle" />
    </AppPressable>
  );
}

/** A plain row for a website page under Account: icon, title and an outward chevron. */
export function AccountLinkRow({
  icon,
  title,
  onPress,
}: {
  icon: IconName;
  title: string;
  onPress: () => void;
}) {
  return (
    <AppPressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={title}
      accessibilityHint="Opens the Ryno website"
      className="-mx-2 min-h-[52px] flex-row items-center rounded-2xl px-2 py-2 active:bg-surface-muted"
    >
      <AppView className="mr-3 w-8 items-center">
        <Icon name={icon} size={20} tone="foreground" />
      </AppView>
      <AppText className="flex-1 pr-2 text-label-md text-foreground">{title}</AppText>
      <Icon name="chevron.right" size={14} tone="icon-subtle" />
    </AppPressable>
  );
}

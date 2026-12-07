import { AppPressable, AppText, AppView, Icon, IconBadge, type IconName } from '@/components/ui';
import type { ThemeColor } from '@/theme/use-theme-color';
import { cn } from '@/utils/cn';

/** One of the three shortcut tiles under the name (Help, Wallet, Saved): icon over label on grey. */
export function AccountTile({
  icon,
  label,
  badge,
  onPress,
}: {
  icon: IconName;
  label: string;
  badge?: string;
  onPress: () => void;
}) {
  return (
    <AppPressable
      onPress={onPress}
      pressScale={0.97}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge}` : label}
      className="h-[88px] flex-1 items-center justify-center gap-2 rounded-2xl bg-surface-muted active:opacity-80"
    >
      <Icon name={icon} size={24} tone="foreground" />
      <AppText numberOfLines={1} className="text-[14px] font-semibold text-foreground">
        {label}
      </AppText>
      {badge ? (
        <AppView className="absolute right-2 top-2 h-5 min-w-5 items-center justify-center rounded-full bg-inverse px-1.5">
          <AppText className="text-[12px] font-bold leading-[14px] text-inverse-foreground">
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
        <AppText className="text-[18px] font-bold text-foreground">{title}</AppText>
        <AppText className="mt-1 text-[14px] leading-[19px] text-muted">{subtitle}</AppText>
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
export function LogoutRow({ onPress }: { onPress: () => void }) {
  return (
    <AppPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Log out"
      className="min-h-[60px] flex-row items-center rounded-2xl py-2.5 active:bg-surface-muted"
    >
      <AppView className="w-12 items-start pl-1">
        <Icon name="lock.fill" size={22} tone="danger" />
      </AppView>
      <AppText className="flex-1 text-[16px] font-medium text-danger">Log out</AppText>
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
      className="min-h-[52px] flex-row items-center rounded-2xl py-2 active:bg-surface-muted"
    >
      <AppView className="w-12 items-start pl-1">
        <Icon name={icon} size={20} tone="foreground" />
      </AppView>
      <AppText className="flex-1 text-[16px] text-foreground">{title}</AppText>
      <Icon name="chevron.right" size={14} tone="icon-subtle" />
    </AppPressable>
  );
}

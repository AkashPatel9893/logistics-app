import { AppPressable, AppText, Icon, type IconName } from '@/components/ui';

export interface ContactButtonProps {
  icon: IconName;
  label: string;
  onPress: () => void;
}

/** A Help tile: an icon and label on the left, a chevron on the right; two sit side by side. */
export function ContactButton({ icon, label, onPress }: ContactButtonProps) {
  return (
    <AppPressable
      onPress={onPress}
      pressScale={0.97}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="min-h-[76px] flex-1 flex-row items-center rounded-3xl border border-border/60 bg-surface px-4 py-3 shadow-card-subtle"
    >
      <Icon name={icon} size={18} tone="foreground" />
      <AppText
        numberOfLines={2}
        className="ml-3 flex-1 pr-2 text-label-md font-medium text-foreground"
      >
        {label}
      </AppText>
      <Icon name="chevron.right" size={14} tone="icon-subtle" />
    </AppPressable>
  );
}

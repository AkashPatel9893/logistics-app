import { ActionPill, AppText, AppView, LiquidGlassBackButton } from '@/components/ui';

export interface TrackingHeaderProps {
  onBack: () => void;
  title?: string;
  onHelp?: () => void;
}

export function TrackingHeader({
  onBack,
  title = 'Track your package',
  onHelp,
}: TrackingHeaderProps) {
  return (
    <AppView className="z-10 flex-row items-center gap-3 rounded-b-[28px] bg-brand px-5 pb-3 pt-safe-offset-2 shadow-header-bar">
      <LiquidGlassBackButton onPress={onBack} size={40} controlSize="regular" />
      <AppText
        accessibilityRole="header"
        numberOfLines={1}
        className="flex-1 text-heading-xs font-bold tracking-tight text-brand-foreground"
      >
        {title}
      </AppText>
      {onHelp ? (
        <ActionPill
          label="Help"
          variant="glass"
          size="sm"
          accessibilityLabel="Help with this order"
          onPress={onHelp}
        />
      ) : null}
    </AppView>
  );
}

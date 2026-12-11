import { AppPressable, AppText, AppView, LiquidGlassBackButton } from '@/components/ui';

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
        <AppPressable
          onPress={onHelp}
          accessibilityLabel="Help with this order"
          hitSlop={8}
          className="rounded-full bg-white/20 px-3.5 py-2"
        >
          <AppText className="text-label-sm font-bold text-brand-foreground">Help</AppText>
        </AppPressable>
      ) : null}
    </AppView>
  );
}

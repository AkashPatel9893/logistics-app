import { AppSpinner } from '@/components/feedback';
import { AppPressable, AppText, Icon } from '@/components/ui';

export interface RebookButtonProps {
  onPress: () => void;
  isBusy: boolean;
}

/** A small white "↻ Rebook" pill under a past trip, like Uber's Activity list. */
export function RebookButton({ onPress, isBusy }: RebookButtonProps) {
  return (
    <AppPressable
      onPress={onPress}
      disabled={isBusy}
      pressScale={0.96}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel="Book again"
      accessibilityState={{ busy: isBusy }}
      className="min-h-8 flex-row items-center gap-1.5 rounded-full bg-background px-3 py-1 active:opacity-70"
    >
      {isBusy ? (
        <AppSpinner tone="foreground" />
      ) : (
        <Icon name="arrow.clockwise" size={14} tone="foreground" />
      )}
      <AppText className="text-label-sm font-medium text-foreground">Rebook</AppText>
    </AppPressable>
  );
}

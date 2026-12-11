import { AppSpinner } from '@/components/feedback';
import { AppPressable, AppText, Icon } from '@/components/ui';

export interface CancelOrderButtonProps {
  onPress: () => void;
  isBusy: boolean;
}

/** A small "✕ Cancel" pill under an order that is still looking for a driver. */
export function CancelOrderButton({ onPress, isBusy }: CancelOrderButtonProps) {
  return (
    <AppPressable
      onPress={onPress}
      disabled={isBusy}
      pressScale={0.96}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel="Cancel trip"
      accessibilityState={{ busy: isBusy }}
      className="h-8 flex-row items-center gap-1.5 rounded-full bg-background px-3 active:opacity-70"
    >
      {isBusy ? (
        <AppSpinner tone="danger" />
      ) : (
        <Icon name="xmark.circle.fill" size={14} tone="danger" />
      )}
      <AppText className="text-label-sm font-medium text-danger">Cancel</AppText>
    </AppPressable>
  );
}

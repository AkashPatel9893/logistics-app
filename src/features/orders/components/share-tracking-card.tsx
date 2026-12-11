import { AppSpinner } from '@/components/feedback';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';

export interface ShareTrackingCardProps {
  deliveryOtp: string;
  isSharing: boolean;
  onShare: () => void;
}

export function ShareTrackingCard({ deliveryOtp, isSharing, onShare }: ShareTrackingCardProps) {
  return (
    <AppView
      row
      className="mt-4 items-center rounded-3xl border border-border/60 bg-surface p-4 shadow-card-subtle"
    >
      <AppView className="flex-1">
        <AppText className="text-label-sm text-muted">Receiver&apos;s delivery code</AppText>
        {deliveryOtp ? (
          <AppText className="mt-0.5 text-heading-sm font-bold tracking-[3px] text-foreground">
            {deliveryOtp}
          </AppText>
        ) : (
          <AppText className="text-label-sm font-medium text-subtle">
            Shown once a driver is assigned
          </AppText>
        )}
      </AppView>
      <AppPressable
        onPress={onShare}
        disabled={isSharing || !deliveryOtp}
        accessibilityLabel="Share the delivery code with the receiver"
        className="flex-row items-center gap-1.5 rounded-full bg-surface-muted px-4 py-2.5"
      >
        {isSharing ? (
          <AppSpinner />
        ) : (
          <Icon name="square.and.arrow.up" size={15} tone="foreground" />
        )}
        <AppText className="text-label-md font-medium text-foreground">Share</AppText>
      </AppPressable>
    </AppView>
  );
}

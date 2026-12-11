import { ActionPill, AppText, AppView } from '@/components/ui';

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
      <AppView className="flex-1 pr-3">
        <AppText className="text-label-sm text-muted">Receiver&apos;s delivery code</AppText>
        {deliveryOtp ? (
          <AppText className="mt-0.5 text-heading-sm font-bold tabular-nums tracking-[3px] text-foreground">
            {deliveryOtp}
          </AppText>
        ) : (
          <AppText className="text-label-sm font-medium text-subtle">
            Shown once a driver is assigned
          </AppText>
        )}
      </AppView>
      <ActionPill
        label="Share"
        icon="square.and.arrow.up"
        variant="muted"
        size="md"
        loading={isSharing}
        disabled={!deliveryOtp}
        accessibilityLabel="Share the delivery code with the receiver"
        onPress={onShare}
      />
    </AppView>
  );
}

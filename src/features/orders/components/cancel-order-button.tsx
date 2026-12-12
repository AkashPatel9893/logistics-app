import { ActionPill } from '@/components/ui';

export interface CancelOrderButtonProps {
  onPress: () => void;
  isBusy: boolean;
}

/** A small "✕ Cancel" pill under an order that is still looking for a driver. */
export function CancelOrderButton({ onPress, isBusy }: CancelOrderButtonProps) {
  return (
    <ActionPill
      label="Cancel"
      icon="xmark.circle.fill"
      variant="danger"
      size="sm"
      loading={isBusy}
      accessibilityLabel="Cancel trip"
      onPress={onPress}
    />
  );
}

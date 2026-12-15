import { ActionPill } from '@/components/ui';

export interface RebookButtonProps {
  onPress: () => void;
  isBusy: boolean;
}

/** A small white "↻ Rebook" pill under a past trip, like Uber's Activity list. */
export function RebookButton({ onPress, isBusy }: RebookButtonProps) {
  return (
    <ActionPill
      label="Rebook"
      icon="arrow.clockwise"
      variant="surface"
      size="sm"
      loading={isBusy}
      accessibilityLabel="Book again"
      onPress={onPress}
    />
  );
}

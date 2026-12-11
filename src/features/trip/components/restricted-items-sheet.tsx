import { AppText, AppView } from '@/components/ui';
import { BookingSheet } from '@/components/feedback/booking-sheet';

export interface RestrictedItemsSheetProps {
  visible: boolean;
  items: readonly string[];
  onClose: () => void;
}

export function RestrictedItemsSheet({ visible, items, onClose }: RestrictedItemsSheetProps) {
  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      title="Restricted items"
      subtitle="These can't be sent with Ryno."
    >
      <AppView className="gap-2.5 pb-2">
        {items.map((item) => (
          <AppView key={item} row className="items-start">
            <AppText className="mr-2 text-label-md text-muted">•</AppText>
            <AppText className="flex-1 text-label-md text-foreground">{item}</AppText>
          </AppView>
        ))}
      </AppView>
    </BookingSheet>
  );
}

import { BookingSheet, SheetOption } from '@/components/feedback/booking-sheet';
import { AppText, AppView, Button, XMarkIcon } from '@/components/ui';
import type { OrderStopProgress } from '@/types/api-models';

export interface BookingCancelledSheetProps {
  visible: boolean;
  onClose: () => void;
  orderNumber: string;
  fee: number | null;
}

export function BookingCancelledSheet({
  visible,
  onClose,
  orderNumber,
  fee,
}: BookingCancelledSheetProps) {
  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      title="Booking cancelled"
      footer={<Button label="Okay" className="h-14" onPress={onClose} />}
    >
      <AppView className="items-center pb-2">
        <AppView center className="size-16 rounded-full bg-danger/10">
          <XMarkIcon size={30} tone="danger" />
        </AppView>
        <AppText className="mt-3 text-center text-[14px] leading-[20px] text-muted">
          Your booking #{orderNumber} has been cancelled.
          {fee ? ` A cancellation charge of ₹${fee} applies.` : ' No charge applies.'}
        </AppText>
      </AppView>
    </BookingSheet>
  );
}

export interface ShareStopSheetProps {
  visible: boolean;
  onClose: () => void;
  stops: OrderStopProgress[];
  onSelectStop: (stop: OrderStopProgress) => void;
}

export function ShareStopSheet({ visible, onClose, stops, onSelectStop }: ShareStopSheetProps) {
  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      title="Share live tracking"
      subtitle="Choose which drop stop to share"
      footer={<Button label="Cancel" variant="ghost" className="h-12" onPress={onClose} />}
    >
      <AppView className="gap-2">
        {stops.map((stop) => (
          <SheetOption
            key={stop.id || String(stop.number)}
            label={`Stop ${stop.number} · ${stop.label || stop.contactName || 'Drop'}`}
            icon="mappin"
            selected={false}
            onPress={() => onSelectStop(stop)}
          />
        ))}
      </AppView>
    </BookingSheet>
  );
}

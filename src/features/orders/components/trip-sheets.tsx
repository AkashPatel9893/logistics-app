import { BookingSheet, SheetOption } from '@/components/feedback/booking-sheet';
import { AppText, AppView, Button } from '@/components/ui';
import type { OrderStopProgress } from '@/types/api-models';
import { formatFare } from '@/utils/format';

export interface BookingCancelledSheetProps {
  visible: boolean;
  onClose: () => void;
  orderNumber: string;
  fee: number | null;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <AppView row className="items-center justify-between gap-4 py-3">
      <AppText className="shrink-0 text-label-sm text-muted">{label}</AppText>
      {/* Shrinks to fit: Android ignores "…" on selectable text, so a long booking number was cut. */}
      <AppText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        className="flex-1 text-right text-label-sm font-semibold text-foreground"
      >
        {value}
      </AppText>
    </AppView>
  );
}

/**
 * After a cancellation: the title says what happened, the subtitle says whether it cost anything,
 * and a grey card lists the booking number and the charge. One "Done" button closes it.
 */
export function BookingCancelledSheet({
  visible,
  onClose,
  orderNumber,
  fee,
}: BookingCancelledSheetProps) {
  const charge = fee ? formatFare(fee) : null;
  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      title="Booking cancelled"
      subtitle={charge ? `A ${charge} cancellation charge applies` : 'No charge applies'}
      footer={<Button label="Done" onPress={onClose} />}
    >
      <AppView className="mb-1 rounded-2xl bg-grouped px-4">
        <DetailRow label="Booking" value={`#${orderNumber}`} />
        <AppView className="h-px bg-divider" />
        <DetailRow label="Cancellation charge" value={charge ?? 'None'} />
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
      footer={<Button label="Cancel" variant="ghost" size="md" onPress={onClose} />}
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

import { useState } from 'react';

import { BookingSheet } from '@/components/feedback/booking-sheet';
import { AppText, AppView, Button, StarRating } from '@/components/ui';

export interface RateTripSheetProps {
  visible: boolean;
  driverName: string;
  isSubmitting: boolean;
  onRate: (rating: number) => void;
  onClose: () => void;
}

/** Auto-presented prompt after delivery completion so every trip collects a driver rating. */
export function RateTripSheet({
  visible,
  driverName,
  isSubmitting,
  onRate,
  onClose,
}: RateTripSheetProps) {
  const [stars, setStars] = useState(0);

  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setStars(0);
  }

  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      title="Delivery complete!"
      subtitle={`How was your delivery with ${driverName}?`}
      footer={
        <AppView className="gap-2.5">
          <Button
            label="Submit rating"
            variant="primary"
            disabled={stars === 0}
            loading={isSubmitting}
            onPress={() => {
              if (stars > 0) {
                onRate(stars);
                onClose();
              }
            }}
          />
          <Button label="Not now" variant="ghost" size="md" onPress={onClose} />
        </AppView>
      }
    >
      <AppView className="items-center py-4">
        <StarRating value={stars} onChange={isSubmitting ? undefined : setStars} />
        <AppText className="mt-3 text-label-sm text-muted">
          {stars > 0 ? `You selected ${stars} out of 5 stars` : 'Tap a star to rate your driver'}
        </AppText>
      </AppView>
    </BookingSheet>
  );
}

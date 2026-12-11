import { useState } from 'react';

import { BookingSheet } from '@/components/feedback/booking-sheet';
import { AppText, AppView, Button, StarRating, TextField } from '@/components/ui';

const MAX_COMMENT_LENGTH = 500;

export interface RateTripSheetProps {
  visible: boolean;
  driverName: string;
  isSubmitting: boolean;
  onRate: (rating: number, comment?: string) => void;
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
  const [comment, setComment] = useState('');

  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setStars(0);
      setComment('');
    }
  }

  return (
    <BookingSheet
      visible={visible}
      onClose={isSubmitting ? () => undefined : onClose}
      title="Delivery complete!"
      subtitle={`How was your delivery with ${driverName}?`}
      footer={
        <AppView className="gap-2.5">
          <Button
            label="Submit rating"
            variant="primary"
            disabled={stars === 0 || isSubmitting}
            loading={isSubmitting}
            onPress={() => {
              if (stars > 0) {
                onRate(stars, comment.trim() || undefined);
              }
            }}
          />
          <Button
            label="Not now"
            variant="ghost"
            size="md"
            disabled={isSubmitting}
            onPress={onClose}
          />
        </AppView>
      }
    >
      <AppView className="items-center py-3">
        <StarRating value={stars} onChange={isSubmitting ? undefined : setStars} />
        <AppText className="mt-3 text-label-sm text-muted">
          {stars > 0 ? `You selected ${stars} out of 5 stars` : 'Tap a star to rate your driver'}
        </AppText>
      </AppView>
      <TextField
        className="mt-2"
        value={comment}
        onChangeText={setComment}
        placeholder="Share a quick note about your delivery (optional)"
        multiline
        maxLength={MAX_COMMENT_LENGTH}
        editable={!isSubmitting}
        inputClassName="min-h-[84px]"
        textAlignVertical="top"
        accessibilityLabel="Rating comment"
      />
      <AppText className="mt-1 text-right text-label-xs tabular-nums text-muted">
        {comment.length}/{MAX_COMMENT_LENGTH}
      </AppText>
    </BookingSheet>
  );
}

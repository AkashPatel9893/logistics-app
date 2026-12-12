import { AppText, AppView, StarRating } from '@/components/ui';

export interface DeliveryRatingProps {
  driverName: string;
  rating: number | null;
  alreadyRated?: boolean;
  isSubmitting?: boolean;
  onRate: (rating: number) => void;
}

export function DeliveryRating({
  driverName,
  rating,
  alreadyRated = false,
  isSubmitting = false,
  onRate,
}: DeliveryRatingProps) {
  const locked = rating != null || alreadyRated;

  return (
    <AppView className="mt-2 items-center border-t border-divider pt-4">
      <AppText className="mb-2 text-center text-label-sm font-semibold text-foreground">
        {locked ? 'Thanks for your rating' : `Rate your delivery with ${driverName}`}
      </AppText>
      <StarRating value={rating ?? 0} onChange={locked || isSubmitting ? undefined : onRate} />
    </AppView>
  );
}

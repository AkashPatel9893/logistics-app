import { Skeleton } from '@/components/feedback';
import { AppText, AppView, Button } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import type { RideQuote, RideQuoteOption } from '@/types/api-models';
import { cn } from '@/utils/cn';
import { ApiError, getErrorMessage } from '@/utils/error';

const CARD = 'rounded-3xl border border-border/60 bg-surface shadow-card-subtle';

export interface ReviewFareCardProps {
  selected: RideQuoteOption | null;
  quoteData: RideQuote | undefined;
  isError: boolean;
  error: unknown;
  onChooseAnother: () => void;
  onRetry: () => void;
  onContactSupport?: () => void;
}

/**
 * Fallback card rendered only when the quote is loading, unavailable, or errored.
 * When a quote is loaded, only the total (and discount math when applied) is shown in the footer.
 */
export function ReviewFareCard({
  selected,
  quoteData,
  isError,
  error,
  onChooseAnother,
  onRetry,
  onContactSupport,
}: ReviewFareCardProps) {
  const { t } = useTranslation();
  if (selected) return null;
  const isBookingBlocked = error instanceof ApiError && error.code === 'CUSTOMER_BOOKING_BLOCKED';

  return (
    <AppView className={cn(CARD, 'mt-4 p-4')}>
      {quoteData ? (
        <AppView className="items-center py-4">
          <AppText className="text-center text-label-sm text-muted">
            This vehicle is no longer available.
          </AppText>
          <Button label="Choose another" variant="ghost" size="sm" onPress={onChooseAnother} />
        </AppView>
      ) : isError ? (
        <AppView className="items-center py-4">
          <AppText className="text-center text-label-sm text-muted">
            {getErrorMessage(error)}
          </AppText>
          {isBookingBlocked && onContactSupport ? (
            <Button
              label={t('bookingBlocked.contactSupport')}
              variant="primary"
              size="sm"
              className="mt-3"
              onPress={onContactSupport}
            />
          ) : !isBookingBlocked ? (
            <Button label={t('common.tryAgain')} variant="ghost" size="sm" onPress={onRetry} />
          ) : null}
        </AppView>
      ) : (
        <AppView row className="mt-1 items-end justify-between">
          <Skeleton className="h-3.5 w-32 rounded-md" />
          <Skeleton className="h-7 w-20 rounded-lg" />
        </AppView>
      )}
    </AppView>
  );
}

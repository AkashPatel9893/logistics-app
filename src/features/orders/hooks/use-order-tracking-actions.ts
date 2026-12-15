import { useState } from 'react';

import {
  useCancelOrder,
  useRateOrder,
  useShareTracking,
} from '@/features/orders/api/use-order-queries';
import { Alert, openExternalUrl, shareText } from '@/services/native/native';
import type { Order } from '@/types/api-models';
import { ApiError, getErrorMessage } from '@/utils/error';

import { isOrderAlreadyRated, markOrderAlreadyRated } from '../rated-orders-storage';
import { shareTrackingLink } from '../share-tracking';

export function useOrderTrackingActions(
  order: Order | undefined,
  options?: { onCancelled?: () => void },
) {
  const cancelOrder = useCancelOrder();
  const rateOrder = useRateOrder();
  const shareTracking = useShareTracking();
  const [ratedRecord, setRatedRecord] = useState<{ orderId: string; rating: number } | null>(null);
  const [alreadyRatedOrderId, setAlreadyRatedOrderId] = useState<string | null>(null);

  const userRating = order && ratedRecord?.orderId === order.id ? ratedRecord.rating : null;
  const alreadyRated =
    Boolean(order) &&
    (userRating !== null ||
      order?.rating != null ||
      alreadyRatedOrderId === order?.id ||
      isOrderAlreadyRated(order?.id));

  const handleContactDriver = () => {
    if (!order?.driver?.phone) return;
    openExternalUrl(
      `tel:${order.driver.phone}`,
      `Please dial ${order.driver.phone} manually.`,
      'Unable to call',
    );
  };

  const handleCancel = ({ code, text }: { code: string; text: string }) => {
    if (!order) return;
    cancelOrder.mutate(
      { id: order.id, reasonCode: code, reasonText: text },
      {
        onSuccess: () => options?.onCancelled?.(),
        onError: (error) => Alert.alert('Something went wrong', getErrorMessage(error)),
      },
    );
  };

  const handleRate = (rating: number, comment?: string, onDone?: () => void) => {
    if (!order) return;
    rateOrder.mutate(
      { id: order.id, rating, comment },
      {
        onSuccess: () => {
          setRatedRecord({ orderId: order.id, rating });
          onDone?.();
        },
        onError: (error) => {
          // Handle 409 ALREADY_RATED by locking the rating CTA and closing any prompt cleanly.
          if (error instanceof ApiError && error.code === 'ALREADY_RATED') {
            markOrderAlreadyRated(order.id);
            setAlreadyRatedOrderId(order.id);
            onDone?.();
            Alert.alert('Already rated', 'You rated this trip earlier. Thank you!');
            return;
          }
          Alert.alert(
            'Rating not saved',
            'We could not save your rating right now. Please try again later.',
          );
        },
      },
    );
  };

  const handleShare = async (stopId?: string, code = order?.deliveryOtp) => {
    if (!order) return;
    try {
      const link = await shareTracking.mutateAsync({ id: order.id, stopId });
      await shareTrackingLink(link, order.pickup.contact?.name ?? null, code ?? '');
    } catch {
      await shareText(
        code
          ? `Your RYNO delivery #${order.number} is on the way. Give this code to the driver only when you receive the parcel: ${code}`
          : `Your RYNO delivery #${order.number} has been booked.`,
      );
    }
  };

  return {
    userRating,
    alreadyRated,
    isCancelling: cancelOrder.isPending,
    isRating: rateOrder.isPending,
    isSharing: shareTracking.isPending,
    handleContactDriver,
    handleCancel,
    handleRate,
    handleShare,
  };
}

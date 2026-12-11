import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { ordersApi } from '@/features/orders/api/orders-api';
import { useVehicleCatalog } from '@/queries/use-vehicle-catalog';
import { alertNotServiceable, isServiceable } from '@/services/location/serviceability';
import { haptics } from '@/services/native/haptics';
import { Alert } from '@/services/native/native';
import { useRouter } from '@/services/navigation';
import { mapPickerHref } from '@/services/navigation/map-picker-route';
import { useTripStore } from '@/store';
import type { Order } from '@/types/api-models';
import { getErrorMessage } from '@/utils/error';

import { isFinishedOrder } from '../order-stage-labels';

export function canRebook(order: Order): boolean {
  return (
    isFinishedOrder(order.status) && order.pickup.location !== null && order.drop.location !== null
  );
}

export function useRebook() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [rebookingId, setRebookingId] = useState<string | null>(null);
  const catalog = useVehicleCatalog().data;

  const vehicleIdFor = (order: Order): string | null =>
    order.vehicle.id ||
    [...(catalog?.featured ?? []), ...(catalog?.standard ?? [])].find(
      (vehicle) => vehicle.name === order.vehicle.name,
    )?.id ||
    null;

  const rebook = async (order: Order) => {
    if (rebookingId || !order.pickup.location || !order.drop.location) return;
    haptics.tap();
    setRebookingId(order.id);
    try {
      const needsFullOrder =
        !order.drop.contact?.name ||
        !order.drop.contact?.phone ||
        !order.pickup.contact?.name ||
        !order.pickup.contact?.phone ||
        order.pickup.instruction === undefined ||
        order.drop.instruction === undefined;
      const resolvedOrder = needsFullOrder ? await ordersApi.get(order.id) : order;
      if (!resolvedOrder.pickup.location || !resolvedOrder.drop.location) return;
      if (!(await isServiceable(resolvedOrder.pickup.location))) {
        return alertNotServiceable('pickup');
      }
      const midPoints = resolvedOrder.route.slice(1, -1);
      for (const stopPoint of midPoints) {
        if (!(await isServiceable(stopPoint))) {
          return alertNotServiceable('stop');
        }
      }
      if (!(await isServiceable(resolvedOrder.drop.location))) {
        return alertNotServiceable('drop');
      }
      // Drop any cached quote so Rebook always requests a fresh quoteId.
      queryClient.removeQueries({ queryKey: ['rides', 'quote'] });
      const store = useTripStore.getState();
      store.rebookFromOrder(resolvedOrder, vehicleIdFor(resolvedOrder));
      // Preserve pickup and drop stop instructions on the rebooked draft.
      const { draft } = useTripStore.getState();
      if (draft.pickupDetails && resolvedOrder.pickup.instruction) {
        store.setPickupDetails({
          ...draft.pickupDetails,
          instruction: resolvedOrder.pickup.instruction,
        });
      }
      if (draft.dropDetails && resolvedOrder.drop.instruction) {
        store.setDropDetails({
          ...draft.dropDetails,
          instruction: resolvedOrder.drop.instruction,
        });
      }
      if (resolvedOrder.drop.contact?.name && resolvedOrder.drop.contact?.phone) {
        router.push('/trip-confirmation');
      } else {
        router.push(
          mapPickerHref({ mode: 'confirm', kind: 'drop', region: resolvedOrder.drop.location }),
        );
      }
    } catch (error) {
      Alert.alert('Could not book again', getErrorMessage(error));
    } finally {
      setRebookingId(null);
    }
  };

  return { rebook, rebookingId };
}

import { AppView, Icon } from '@/components/ui';
import type { Order } from '@/types/api-models';

import { OrderHistoryRow, OrderHistoryRowSkeleton } from './order-history-row';

/**
 * Trips to pick on Help, drawn like the Orders list: a grey card per trip with
 * the vehicle, the drop place, "6 Dec · 5:14 AM · Tata Ace" and the amount and status, and a
 * chevron on the right since the row opens the report form.
 */
export function HelpTripList({
  trips,
  onPress,
}: {
  trips: Order[];
  onPress: (order: Order) => void;
}) {
  return (
    <AppView>
      {trips.map((trip) => (
        <OrderHistoryRow
          key={trip.id}
          order={trip}
          onPress={onPress}
          pressHint="Get help with this trip"
          trailing={
            <AppView className="pl-1 pr-1">
              <Icon name="chevron.right" size={16} tone="icon-subtle" />
            </AppView>
          }
        />
      ))}
    </AppView>
  );
}

export function HelpTripListSkeleton() {
  return (
    <AppView>
      <OrderHistoryRowSkeleton />
      <OrderHistoryRowSkeleton />
    </AppView>
  );
}

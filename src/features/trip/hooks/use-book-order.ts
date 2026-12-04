import { ApiError, getErrorMessage } from '@/lib/api/api-error';
import type { RideQuoteOption } from '@/lib/api/models';
import type { GeoPoint } from '@/lib/geo';
import { Alert } from '@/lib/native';
import { useRouter } from '@/lib/navigation';
import { requestPushPermission } from '@/lib/push';
import { useCreateOrder } from '@/queries';
import { draftStops, useAuthStore, useTripStore, type StopDetails, type TripDraft } from '@/stores';

import type { GoodsType } from '../components/goods-type-sheet';
import type { PaymentModeId } from '../components/payment-mode-sheet';
import { saveLocalRecentAddress } from '../recent-addresses';

function rememberTripPlaces(draft: TripDraft): void {
  const places = [
    {
      label: draft.pickupLabel,
      address: draft.pickupAddress,
      region: draft.pickupRegion,
      details: draft.pickupDetails,
      usedAsDrop: false,
    },
    ...draftStops(draft).map((stop) => ({ ...stop, usedAsDrop: true })),
  ];
  places
    .filter((place) => place.label && place.region)
    .reverse()
    .forEach((place) =>
      saveLocalRecentAddress({
        id: `recent:${place.label}:${place.region?.latitude}:${place.region?.longitude}`,
        name: place.label,
        address: place.address,
        iconType: 'search',
        isFavorite: false,
        isSaved: false,
        location: place.region,
        usedAsDrop: place.usedAsDrop,
        // Kept on this device so "Send again" doesn't ask who receives it a second time.
        contactName: place.details?.contactName || null,
        contactPhone: place.details?.contactPhone || null,
      }),
    );
}

function toOrderStop(
  label: string,
  street: string | undefined,
  location: GeoPoint | null,
  details: StopDetails | null,
  fallbackContact: { name: string; phone: string } | null = null,
) {
  return {
    label,
    street,
    location,
    houseNumber: details?.houseNumber ?? '',
    instruction: details?.instruction ?? '',
    contact: details ? { name: details.contactName, phone: details.contactPhone } : fallbackContact,
  };
}

function buildOrderPayload(
  draft: TripDraft,
  fallbackSender: { name: string; phone: string } | null,
  selected: RideQuoteOption,
  goods: GoodsType | null,
  paymentMethod: PaymentModeId,
) {
  return {
    pickup: toOrderStop(
      draft.pickupLabel,
      draft.pickupStreet,
      draft.pickupRegion,
      draft.pickupDetails,
      fallbackSender,
    ),
    drop: toOrderStop(
      draft.dropLabel || 'Drop location',
      draft.dropStreet,
      draft.dropRegion,
      draft.dropDetails,
    ),
    stops: draft.midStops.map((stop) =>
      toOrderStop(stop.label || 'Stop', stop.street, stop.region, stop.details),
    ),
    vehicleId: selected.vehicleId,
    quoteId: selected.quoteId,
    priority: selected.priority.active,
    couponCode: selected.coupon?.valid ? draft.couponCode : null,
    // Left out, the order goes as general cargo (see ordersApi.create).
    goods: goods ? { category: goods.category, description: goods.label } : null,
    paymentMethod,
  };
}

export function useBookOrder({
  selected,
  goods,
  paymentMethod,
  goodsRequired,
  onRequireGoods,
}: {
  selected: RideQuoteOption | null;
  goods: GoodsType | null;
  paymentMethod: PaymentModeId;
  /** Only a customer's first booking must name the goods; after that it is optional. */
  goodsRequired: boolean;
  onRequireGoods: () => void;
}) {
  const router = useRouter();
  const draft = useTripStore((s) => s.draft);
  const user = useAuthStore((s) => s.user);
  const createOrder = useCreateOrder();

  const fallbackContact = user?.name && user.phone ? { name: user.name, phone: user.phone } : null;

  const bookOrder = () => {
    if (!selected || createOrder.isPending) return;
    if (!goods && goodsRequired) {
      onRequireGoods();
      return;
    }
    const payload = buildOrderPayload(draft, fallbackContact, selected, goods, paymentMethod);
    // Catch a stop without a contact here, with a way to fix it, rather than failing the request.
    const missing = [payload.pickup, ...payload.stops, payload.drop].find(
      (stop) => !stop.contact?.name || !stop.contact.phone,
    );
    if (missing) {
      const isPickup = missing === payload.pickup;
      Alert.alert(
        isPickup ? 'Add sender details' : 'Add receiver details',
        `Who should the driver call at "${missing.label}"? Add a name and mobile number.`,
        [
          { text: 'Not now', style: 'cancel' },
          {
            text: 'Add details',
            onPress: () =>
              isPickup
                ? router.push({ pathname: '/location-select', params: { target: 'pickup' } })
                : draft.midStops.length > 0
                  ? router.push({ pathname: '/add-stops', params: { mode: 'edit' } })
                  : router.push('/location-select'),
          },
        ],
      );
      return;
    }
    createOrder.mutate(payload, {
      onSuccess: (order) => {
        rememberTripPlaces(useTripStore.getState().draft);
        requestPushPermission();
        useTripStore.getState().setCouponCode(null);
        router.dismissAll();
        router.push({ pathname: '/order-tracking', params: { orderId: order.id } });
      },
      onError: (error) =>
        Alert.alert(
          'Could not place order',
          error instanceof ApiError ? error.message : getErrorMessage(error),
        ),
    });
  };

  return { bookOrder, isBooking: createOrder.isPending };
}

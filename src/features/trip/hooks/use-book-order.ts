import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/constants/query-keys';
import { getSelectedLanguage, translate } from '@/lib/i18n';
import { ApiError, getErrorMessage } from '@/utils/error';
import type { RideQuoteOption } from '@/types/api-models';
import type { GeoPoint } from '@/utils/geo';
import { Alert } from '@/services/native/native';
import { useRouter } from '@/services/navigation';
import { requestPushPermission } from '@/services/notifications/push';
import { useCreateOrder } from '@/features/orders';
import { draftStops, useAuthStore, useTripStore, type StopDetails, type TripDraft } from '@/store';
import { locationSearchHref } from '@/services/navigation/map-picker-route';
import { formatFare } from '@/utils/format';

import type { GoodsType } from '../components/goods-type-sheet';
import type { PaymentModeId } from '../payment-mode';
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
  expectedWalletPart?: number | null,
  billingGstin?: string | null,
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
    expectedTotal: selected.breakdown.total,
    priority: selected.priority.active,
    couponCode: selected.coupon?.valid ? draft.couponCode : null,
    goods: goods ? { category: goods.category, description: goods.label } : null,
    paymentMethod,
    ...(paymentMethod === 'WALLET' && expectedWalletPart != null ? { expectedWalletPart } : {}),
    ...(billingGstin !== undefined ? { billingGstin } : {}),
  };
}

function parseDetailAmount(details: Record<string, unknown> | null, key: string): number | null {
  const raw = details?.[key];
  if (raw == null || raw === '') return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

export function useBookOrder({
  selected,
  goods,
  paymentMethod,
  expectedWalletPart,
  billingGstin,
  onRequireGoods,
  onWalletSplitReset,
}: {
  selected: RideQuoteOption | null;
  goods: GoodsType | null;
  paymentMethod: PaymentModeId;
  expectedWalletPart?: number | null;
  billingGstin?: string | null;
  onRequireGoods: () => void;
  onWalletSplitReset?: () => void;
}) {
  const router = useRouter();
  const draft = useTripStore((s) => s.draft);
  const user = useAuthStore((s) => s.user);
  const createOrder = useCreateOrder();
  const queryClient = useQueryClient();

  const fallbackContact = user?.name && user.phone ? { name: user.name, phone: user.phone } : null;

  const bookOrder = (overrideExpectedWalletPart?: number | null) => {
    if (!selected || createOrder.isPending) return;
    if (!goods) {
      onRequireGoods();
      return;
    }
    const effectiveWalletPart =
      overrideExpectedWalletPart !== undefined ? overrideExpectedWalletPart : expectedWalletPart;
    const payload = buildOrderPayload(
      draft,
      fallbackContact,
      selected,
      goods,
      paymentMethod,
      effectiveWalletPart,
      billingGstin,
    );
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
                ? router.push(locationSearchHref({ kind: 'pickup' }))
                : draft.midStops.length > 0
                  ? router.push({ pathname: '/add-stops', params: { mode: 'edit' } })
                  : router.push(locationSearchHref()),
          },
        ],
      );
      return;
    }
    createOrder.mutate(payload, {
      onSuccess: (order) => {
        rememberTripPlaces(useTripStore.getState().draft);
        requestPushPermission();
        // Consumed quoteIds must never be reused by a subsequent booking or Rebook.
        queryClient.removeQueries({ queryKey: ['rides', 'quote'] });
        queryClient.removeQueries({ queryKey: ['orders', 'payment-preview'] });
        useTripStore.getState().setCouponCode(null);
        router.dismissAll();
        router.push({ pathname: '/order-tracking', params: { orderId: order.id } });
        // Pay now: Checkout opens over tracking, so closing it leaves "Pay to confirm" there.
        if (paymentMethod === 'ONLINE' && order.payment.dueOnline) {
          router.push({ pathname: '/checkout', params: { for: 'order', orderId: order.id } });
        }
      },
      onError: (error) => {
        const lang = getSelectedLanguage();
        if (error instanceof ApiError && error.code === 'CUSTOMER_BOOKING_BLOCKED') {
          void queryClient.invalidateQueries({ queryKey: queryKeys.me });
          Alert.alert(translate(lang, 'bookingBlocked.title'), error.message, [
            { text: translate(lang, 'common.ok'), style: 'cancel' },
            {
              text: translate(lang, 'bookingBlocked.contactSupport'),
              onPress: () => router.push('/support'),
            },
          ]);
          return;
        }
        if (error instanceof ApiError && error.code === 'WALLET_SPLIT_CHANGED') {
          void queryClient.invalidateQueries({ queryKey: queryKeys.wallet });
          void queryClient.invalidateQueries({ queryKey: queryKeys.walletBalance });
          void queryClient.invalidateQueries({ queryKey: ['orders', 'payment-preview'] });
          const nextWalletPart = parseDetailAmount(error.details, 'wallet_part');
          const nextCashPart = parseDetailAmount(error.details, 'cash_part');
          if (nextWalletPart != null && nextWalletPart > 0) {
            const summary =
              nextCashPart != null && nextCashPart > 0
                ? translate(lang, 'payWith.walletSplitPreview', {
                    wallet: formatFare(nextWalletPart),
                    cash: formatFare(nextCashPart),
                  })
                : translate(lang, 'payWith.walletFullPreview', {
                    wallet: formatFare(nextWalletPart),
                  });
            Alert.alert(translate(lang, 'payWith.walletSplitChangedTitle'), summary, [
              { text: translate(lang, 'common.cancel'), style: 'cancel' },
              {
                text: translate(lang, 'payWith.confirmUpdatedSplit'),
                onPress: () => bookOrder(nextWalletPart),
              },
            ]);
            return;
          }
          onWalletSplitReset?.();
          Alert.alert(
            translate(lang, 'payWith.walletEmptyTitle'),
            translate(lang, 'payWith.walletEmptyBody'),
          );
          return;
        }
        if (error instanceof ApiError && error.code === 'WALLET_BALANCE_EMPTY') {
          void queryClient.invalidateQueries({ queryKey: queryKeys.wallet });
          void queryClient.invalidateQueries({ queryKey: queryKeys.walletBalance });
          void queryClient.invalidateQueries({ queryKey: ['orders', 'payment-preview'] });
          onWalletSplitReset?.();
          Alert.alert(
            translate(lang, 'payWith.walletEmptyTitle'),
            translate(lang, 'payWith.walletEmptyBody'),
          );
          return;
        }
        if (error instanceof ApiError && error.code === 'PRICE_CHANGED') {
          // Fetch the new fares so the screen shows the price they'd now pay.
          void queryClient.invalidateQueries({ queryKey: ['rides', 'quote'] });
          Alert.alert('Price updated', error.message);
          return;
        }
        if (error instanceof ApiError && error.code === 'PREVIOUS_BOOKING_PLACED') {
          // Show the trip that went through in Orders and the live-trip bar.
          void queryClient.invalidateQueries({ queryKey: queryKeys.orders });
          Alert.alert('You already have this booking', error.message);
          return;
        }
        if (error instanceof ApiError && error.code === 'INVALID_GSTIN') {
          Alert.alert(translate(lang, 'gstin.title'), translate(lang, 'gstin.invalidError'));
          return;
        }
        Alert.alert(
          'Could not place order',
          error instanceof ApiError ? error.message : getErrorMessage(error),
        );
      },
    });
  };

  return { bookOrder, isBooking: createOrder.isPending };
}

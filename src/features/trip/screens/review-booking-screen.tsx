import { useCallback, useEffect, useState } from 'react';

import { AnimatedView, AppScrollView, FocusAwareStatusBar } from '@/components/layout';
import { AppSpinner } from '@/components/feedback';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';
import { enterFromBelow } from '@/theme/motion';
import { goBack, useFocusEffect, useRouter } from '@/services/navigation';
import { useOrders, TripStatusStrip } from '@/features/orders';
import { useAppRules, useRideQuote } from '@/features/trip/api/use-catalog-queries';
import { useAuthStore, useTripStore } from '@/store';

import { DEFAULT_BOOKING_RULES, DEFAULT_RESTRICTED_ITEMS, pickNotice } from '../booking-rules';
import { AddressDetailsSheet } from '../components/address-details-sheet';
import {
  GoodsTypeSheet,
  loadLastGoodsType,
  saveLastGoodsType,
  type GoodsType,
} from '../components/goods-type-sheet';
import { loadLastPaymentMode } from '../payment-mode';
import { RestrictedItemsSheet } from '../components/restricted-items-sheet';
import {
  ReviewFareCard,
  ReviewGoodsCard,
  ReviewOffersCard,
  ReviewPaymentButton,
  ReviewRulesCard,
  ReviewSectionTitle,
  ReviewVehicleCard,
} from '../components/review-booking-cards';
import { useBookOrder } from '../hooks/use-book-order';

type Sheet = 'addresses' | 'goods' | 'restricted' | null;

export function ReviewBookingScreen() {
  const router = useRouter();
  const draft = useTripStore((s) => s.draft);
  const user = useAuthStore((s) => s.user);
  const quote = useRideQuote({
    pickup: draft.pickupRegion,
    drop: draft.dropRegion,
    via: draft.midStops.flatMap((stop) => (stop.region ? [stop.region] : [])),
    couponCode: draft.couponCode,
    priority: draft.priority,
  });
  const appRules = useAppRules();
  const [goods, setGoods] = useState<GoodsType | null>(loadLastGoodsType);
  const [paymentMode, setPaymentMode] = useState(loadLastPaymentMode);
  // Pay with saves the choice; pick it up whenever this screen is back in front.
  useFocusEffect(
    useCallback(() => {
      setPaymentMode(loadLastPaymentMode());
    }, []),
  );
  const [sheet, setSheet] = useState<Sheet>(null);
  const closeSheet = () => setSheet(null);

  useEffect(() => () => useTripStore.getState().setCouponCode(null), []);

  const options = quote.data?.options ?? [];
  const selected = options.find((o) => o.vehicleId === draft.selectedVehicleId) ?? null;
  // The quote's notes carry this fare card's numbers (free minutes, ₹/min), so they win over /config.
  const bookingRules = pickNotice(
    selected?.bookingNotes,
    pickNotice(appRules.bookingRules, DEFAULT_BOOKING_RULES),
  );
  const restrictedItems = pickNotice(
    selected?.restrictedItems,
    pickNotice(appRules.restrictedItems, DEFAULT_RESTRICTED_ITEMS),
  );
  const fallbackSender = user ? { name: user.name ?? '', phone: user.phone ?? '' } : null;
  const { data: pastOrders } = useOrders();
  const goodsRequired = pastOrders !== undefined && pastOrders.length === 0;
  const { bookOrder, isBooking } = useBookOrder({
    selected,
    goods,
    paymentMethod: paymentMode.id,
    goodsRequired,
    onRequireGoods: () => setSheet('goods'),
  });

  const total = selected ? formatFare(selected.breakdown.total) : null;
  const ctaLabel =
    !goods && goodsRequired ? 'Choose goods type' : selected ? `Book ${selected.name}` : 'Book now';

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <AppView className="h-14 justify-center px-2">
        <AppPressable
          onPress={() => goBack(router)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
          className="size-11 items-center justify-center rounded-full active:bg-surface-muted"
        >
          <Icon name="chevron.left" size={24} tone="foreground" />
        </AppPressable>
      </AppView>
      <TripStatusStrip />

      <AppScrollView contentContainerClassName="px-4 pb-8">
        <AppText
          accessibilityRole="header"
          className="mb-4 px-1 text-[36px] font-bold tracking-tight text-foreground"
        >
          Review booking
        </AppText>
        <AnimatedView entering={enterFromBelow(0)}>
          <ReviewVehicleCard
            selected={selected}
            draft={draft}
            onPressAddressDetails={() => setSheet('addresses')}
          />
        </AnimatedView>

        <ReviewSectionTitle>Offers</ReviewSectionTitle>
        <AnimatedView entering={enterFromBelow(2)}>
          <ReviewOffersCard
            couponCode={draft.couponCode}
            coupon={selected?.coupon ?? null}
            onPressOffers={() => router.push('/offers')}
            onRemoveCoupon={() => useTripStore.getState().setCouponCode(null)}
          />
        </AnimatedView>

        {selected ? null : (
          <>
            <ReviewSectionTitle>Fare</ReviewSectionTitle>
            <AnimatedView entering={enterFromBelow(3)}>
              <ReviewFareCard
                selected={selected}
                quoteData={quote.data}
                isError={quote.isError}
                error={quote.error}
                onChooseAnother={() => goBack(router)}
                onRetry={() => quote.refetch()}
              />
            </AnimatedView>
          </>
        )}

        <ReviewSectionTitle>What are you sending?</ReviewSectionTitle>
        <AnimatedView entering={enterFromBelow(4)}>
          <ReviewGoodsCard
            goods={goods}
            required={goodsRequired}
            restrictedItems={restrictedItems}
            onPressGoods={() => setSheet('goods')}
            onPressRestricted={() => setSheet('restricted')}
          />
        </AnimatedView>

        <AnimatedView entering={enterFromBelow(5)} className="mt-6">
          <ReviewRulesCard rules={bookingRules} />
        </AnimatedView>
      </AppScrollView>

      <AppView className="border-t border-divider bg-surface px-4 pb-safe-offset-3 pt-3">
        <AppView row className="mb-3 items-center justify-between">
          <ReviewPaymentButton mode={paymentMode} onPress={() => router.push('/pay-with')} />
          {total ? (
            <AppView className="items-end">
              <AppText className="text-[24px] font-bold leading-[26px] tabular-nums text-foreground">
                {total}
              </AppText>
              <AppText className="text-[12px] text-muted">incl. taxes</AppText>
            </AppView>
          ) : null}
        </AppView>
        <AppPressable
          onPress={bookOrder}
          disabled={!selected || isBooking}
          pressScale={0.98}
          accessibilityRole="button"
          accessibilityLabel={ctaLabel}
          accessibilityState={{ busy: isBooking, disabled: !selected }}
          className={cn(
            'h-14 flex-row items-center justify-center gap-2.5 rounded-2xl bg-inverse',
            !selected && 'opacity-50',
          )}
        >
          {isBooking ? <AppSpinner tone="inverse-foreground" /> : null}
          <AppText className="text-[18px] font-bold text-inverse-foreground">
            {isBooking ? 'Booking…' : ctaLabel}
          </AppText>
        </AppPressable>
      </AppView>

      <AddressDetailsSheet
        visible={sheet === 'addresses'}
        onClose={closeSheet}
        draft={draft}
        option={selected}
        fallbackSender={fallbackSender}
      />
      <RestrictedItemsSheet
        visible={sheet === 'restricted'}
        items={restrictedItems}
        onClose={closeSheet}
      />
      <GoodsTypeSheet
        visible={sheet === 'goods'}
        value={goods}
        onConfirm={(picked) => {
          setGoods(picked);
          saveLastGoodsType(picked);
        }}
        onClose={closeSheet}
      />
    </AppView>
  );
}

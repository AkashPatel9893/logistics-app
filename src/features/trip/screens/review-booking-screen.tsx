import { useCallback, useEffect, useState } from 'react';

import {
  AnimatedView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
  LargeTitleScrollView,
  useLargeTitle,
} from '@/components/layout';
import { AppText, AppView, Button } from '@/components/ui';
import { formatFare } from '@/utils/format';
import { enterFromBelow } from '@/theme/motion';
import { goBack, useFocusEffect, useRouter } from '@/services/navigation';
import { useOrders, TripStatusStrip } from '@/features/orders';
import { useAppRules, useRideQuote } from '@/features/trip/api/use-catalog-queries';
import { useAuthStore, useTripStore } from '@/store';

import {
  buildVehicleBookingRules,
  DEFAULT_BOOKING_RULES,
  DEFAULT_RESTRICTED_ITEMS,
  getVehicleLoadingAllowance,
  pickNotice,
} from '../booking-rules';
import { AddressDetailsSheet } from '../components/address-details-sheet';
import {
  GoodsTypeSheet,
  loadLastGoodsType,
  saveLastGoodsType,
  type GoodsType,
} from '../components/goods-type-sheet';
import { GstinSheet } from '../components/gstin-sheet';
import { loadLastPaymentMode } from '../payment-mode';
import { loadSavedGstin, saveGstin } from '@/services/gstin-storage';
import { RestrictedItemsSheet } from '../components/restricted-items-sheet';
import {
  ReviewFareCard,
  ReviewGoodsCard,
  ReviewGstinCard,
  ReviewOffersCard,
  ReviewPaymentButton,
  ReviewRulesCard,
  ReviewSectionTitle,
  ReviewVehicleCard,
} from '../components/review-booking-cards';
import { useBookOrder } from '../hooks/use-book-order';

type Sheet = 'addresses' | 'goods' | 'restricted' | 'gstin' | null;

export function ReviewBookingScreen() {
  const router = useRouter();
  const { scrollY, scrollRef, onScroll } = useLargeTitle();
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
  const [gstin, setGstin] = useState<string | null>(loadSavedGstin);
  const [paymentMode, setPaymentMode] = useState(loadLastPaymentMode);
  // Pay with saves the choice; pick it up whenever this screen is back in front.
  useFocusEffect(
    useCallback(() => {
      setPaymentMode(loadLastPaymentMode());
      setGstin(loadSavedGstin());
    }, []),
  );
  const [sheet, setSheet] = useState<Sheet>(null);
  const closeSheet = () => setSheet(null);

  useEffect(() => () => useTripStore.getState().setCouponCode(null), []);

  const options = quote.data?.options ?? [];
  const selected = options.find((o) => o.vehicleId === draft.selectedVehicleId) ?? null;
  const loadingAllowance = getVehicleLoadingAllowance(selected?.vehicleCode, selected?.name);
  // The quote's notes carry this fare card's numbers (free minutes, ₹/min), so they win over /config.
  const bookingRules = buildVehicleBookingRules(
    selected?.bookingNotes,
    pickNotice(appRules.bookingRules, DEFAULT_BOOKING_RULES),
    loadingAllowance,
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
  const hasCouponDiscount = Boolean(
    selected?.coupon?.valid &&
    selected.coupon.discount > 0 &&
    selected.fare > selected.breakdown.total,
  );
  const originalFare = hasCouponDiscount && selected ? formatFare(selected.fare) : null;
  const discountFare =
    hasCouponDiscount && selected?.coupon?.valid ? formatFare(selected.coupon.discount) : null;
  const ctaLabel =
    !goods && goodsRequired ? 'Choose goods type' : selected ? `Book ${selected.name}` : 'Book now';

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar title="Review booking" scrollY={scrollY} onBack={() => goBack(router)} />

      <LargeTitleScrollView
        scrollRef={scrollRef}
        onScroll={onScroll}
        contentContainerClassName="px-4 pb-8"
      >
        <LargeTitle title="Review booking" className="mb-4 px-1" />
        <TripStatusStrip className="-mx-4" />
        <AnimatedView entering={enterFromBelow(0)}>
          <ReviewVehicleCard
            selected={selected}
            draft={draft}
            loadingAllowance={loadingAllowance}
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

        <AnimatedView entering={enterFromBelow(3)} className="mt-3">
          <ReviewGstinCard gstin={gstin} onPress={() => setSheet('gstin')} />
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
      </LargeTitleScrollView>

      <AppView className="border-t border-divider bg-surface px-4 pb-safe-offset-3 pt-3">
        <AppView row className="mb-3 items-center justify-between gap-3">
          <ReviewPaymentButton mode={paymentMode} onPress={() => router.push('/pay-with')} />
          {total ? (
            <AppView className="items-end">
              {originalFare && discountFare ? (
                <AppText className="text-label-xs font-medium tabular-nums text-muted">
                  {originalFare} -{' '}
                  <AppText className="text-label-xs font-bold tabular-nums text-success">
                    {discountFare}
                  </AppText>
                </AppText>
              ) : null}
              <AppText className="text-heading-sm font-bold tabular-nums text-foreground">
                {total}
              </AppText>
              <AppText className="-mt-0.5 text-label-xs text-muted">incl. taxes</AppText>
            </AppView>
          ) : null}
        </AppView>
        <Button
          label={ctaLabel}
          variant="primary"
          disabled={!selected}
          loading={isBooking}
          onPress={bookOrder}
        />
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
      <GstinSheet
        visible={sheet === 'gstin'}
        value={gstin}
        onSave={(next) => {
          setGstin(next);
          saveGstin(next);
        }}
        onClose={closeSheet}
      />
    </AppView>
  );
}

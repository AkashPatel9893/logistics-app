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
import { useTranslation } from '@/lib/i18n';
import { formatFare } from '@/utils/format';
import { enterFromBelow } from '@/theme/motion';
import { goBack, useFocusEffect, useRouter } from '@/services/navigation';
import { useProfileQuery } from '@/features/auth';
import { TripStatusStrip } from '@/features/orders';
import { useAppRules, useRideQuote } from '@/features/trip/api/use-catalog-queries';
import { useVehicleCatalog } from '@/queries/use-vehicle-catalog';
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
import { RestrictedItemsSheet } from '../components/restricted-items-sheet';
import {
  ReviewGoodsCard,
  ReviewGstinCard,
  ReviewOffersCard,
  ReviewPaymentButton,
  ReviewRulesCard,
  ReviewSectionTitle,
  ReviewVehicleCard,
} from '../components/review-booking-cards';
import { ReviewFareCard } from '../components/review-fare-card';
import { useBookOrder } from '../hooks/use-book-order';

type Sheet = 'addresses' | 'goods' | 'gstin' | 'restricted' | null;

export function ReviewBookingScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { scrollY, scrollRef, onScroll } = useLargeTitle();
  const draft = useTripStore((s) => s.draft);
  const user = useAuthStore((s) => s.user);
  const { data: profile } = useProfileQuery();
  const catalogQuery = useVehicleCatalog();
  const quote = useRideQuote(
    {
      pickup: draft.pickupRegion,
      drop: draft.dropRegion,
      via: draft.midStops.flatMap((stop) => (stop.region ? [stop.region] : [])),
      couponCode: draft.couponCode,
      priority: draft.priority,
    },
    { vehicleId: draft.selectedVehicleId },
  );
  const appRules = useAppRules();
  const [goods, setGoods] = useState<GoodsType | null>(loadLastGoodsType);
  const [gstinOverride, setGstinOverride] = useState<string | null | undefined>(undefined);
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
  const catalogVehicles = catalogQuery.data
    ? [...catalogQuery.data.featured, ...catalogQuery.data.standard]
    : [];
  const selectedCargoSize =
    catalogVehicles.find((v) => v.id === selected?.vehicleId)?.cargoSizeCm ?? null;

  const isQuoteRefreshing = quote.isFetching || quote.isPlaceholderData;
  const loadingAllowance = getVehicleLoadingAllowance(selected?.vehicleCode, selected?.name);
  // The quote's notes carry this fare card's numbers (free minutes, ₹/min), so they win over /config.
  const serverBookingRules =
    selected?.bookingNotes && selected.bookingNotes.length > 0
      ? selected.bookingNotes
      : appRules.bookingRules;
  const bookingRules = buildVehicleBookingRules(
    serverBookingRules,
    DEFAULT_BOOKING_RULES,
    loadingAllowance,
  );
  const restrictedItems = pickNotice(
    selected?.restrictedItems,
    pickNotice(appRules.restrictedItems, DEFAULT_RESTRICTED_ITEMS),
  );
  const profileGstin = profile?.gstin ?? user?.gstin ?? null;
  const activeGstin = gstinOverride !== undefined ? gstinOverride : profileGstin;
  const billingGstin = gstinOverride !== undefined ? gstinOverride : (profileGstin ?? undefined);
  const fallbackSender = user ? { name: user.name ?? '', phone: user.phone ?? '' } : null;
  const { bookOrder, isBooking } = useBookOrder({
    selected,
    goods,
    paymentMethod: paymentMode.id,
    billingGstin,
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
  const ctaLabel = !goods
    ? t('review.chooseGoods')
    : selected
      ? t('review.bookVehicle', { vehicle: selected.name })
      : t('review.bookNow');

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar title={t('review.title')} scrollY={scrollY} onBack={() => goBack(router)} />

      <LargeTitleScrollView
        scrollRef={scrollRef}
        onScroll={onScroll}
        contentContainerClassName="px-4 pb-8"
      >
        <LargeTitle title={t('review.title')} className="mb-4 px-1" />
        <TripStatusStrip className="-mx-4" />
        <AnimatedView entering={enterFromBelow(0)}>
          <ReviewVehicleCard
            selected={selected}
            cargoSizeCm={selectedCargoSize}
            draft={draft}
            onPressAddressDetails={() => setSheet('addresses')}
          />
        </AnimatedView>

        <ReviewSectionTitle>{t('review.offers')}</ReviewSectionTitle>
        <AnimatedView entering={enterFromBelow(2)}>
          <ReviewOffersCard
            couponCode={draft.couponCode}
            coupon={isQuoteRefreshing ? null : (selected?.coupon ?? null)}
            onPressOffers={() =>
              router.push({
                pathname: '/offers',
                params: selected?.quoteId ? { quoteId: selected.quoteId } : undefined,
              })
            }
            onRemoveCoupon={() => useTripStore.getState().setCouponCode(null)}
          />
        </AnimatedView>

        <AnimatedView entering={enterFromBelow(3)} className="mt-3">
          <ReviewGstinCard gstin={activeGstin} onPress={() => setSheet('gstin')} />
        </AnimatedView>

        {!selected ? (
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
        ) : null}

        <ReviewSectionTitle>{t('review.whatSending')}</ReviewSectionTitle>
        <AnimatedView entering={enterFromBelow(4)}>
          <ReviewGoodsCard
            goods={goods}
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
            </AppView>
          ) : null}
        </AppView>
        <Button
          label={ctaLabel}
          variant="primary"
          disabled={!selected || isQuoteRefreshing}
          loading={isBooking || isQuoteRefreshing}
          onPress={() => {
            if (!isQuoteRefreshing) bookOrder();
          }}
        />
      </AppView>

      <AddressDetailsSheet
        visible={sheet === 'addresses'}
        onClose={closeSheet}
        draft={draft}
        option={selected}
        cargoSizeCm={selectedCargoSize}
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
        value={activeGstin}
        onConfirm={(next) => setGstinOverride(next)}
        onClose={closeSheet}
      />
    </AppView>
  );
}

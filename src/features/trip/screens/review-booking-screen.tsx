import { useEffect, useState } from 'react';

import {
  AnimatedView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
  LargeTitleScrollView,
  useLargeTitle,
} from '@/components/layout';
import { AppText, AppView, Button } from '@/components/ui';
import { ONLINE_PAYMENTS_ENABLED } from '@/constants/env';
import { useTranslation } from '@/lib/i18n';
import { formatFare } from '@/utils/format';
import { enterFromBelow } from '@/theme/motion';
import { goBack, useIsFocused, useLocalSearchParams, useRouter } from '@/services/navigation';
import { useProfileQuery } from '@/features/auth';
import { TripStatusStrip, useOrderPaymentPreview } from '@/features/orders';
import { useWalletBalance } from '@/features/wallet';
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
import { BookingPaymentSheet } from '../components/booking-payment-sheet';
import {
  GoodsTypeSheet,
  loadLastGoodsType,
  saveLastGoodsType,
  type GoodsType,
} from '../components/goods-type-sheet';
import { GstinSheet } from '../components/gstin-sheet';
import {
  loadLastPaymentMode,
  saveLastPaymentMode,
  type BookingPaymentSelection,
} from '../payment-mode';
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

type Sheet = 'addresses' | 'goods' | 'gstin' | 'restricted' | 'payment' | null;

export function ReviewBookingScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const { reopenPayment } = useLocalSearchParams<{ reopenPayment?: string }>();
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
  const [paymentMode, setPaymentMode] = useState<BookingPaymentSelection | null>(null);
  const [confirmedSplit, setConfirmedSplit] = useState<{
    walletPart: number;
    cashPart: number;
  } | null>(null);
  const [paymentDraft, setPaymentDraft] = useState<BookingPaymentSelection | null>(null);
  const walletBalance = useWalletBalance(isFocused);
  const [sheet, setSheet] = useState<Sheet>(null);
  const closeSheet = () => {
    setSheet(null);
    if (reopenPayment === '1') router.setParams({ reopenPayment: undefined });
  };

  useEffect(() => () => useTripStore.getState().setCouponCode(null), []);

  const options = quote.data?.options ?? [];
  const selected = options.find((o) => o.vehicleId === draft.selectedVehicleId) ?? null;
  const paymentPreview = useOrderPaymentPreview(
    selected?.quoteId,
    isFocused && !quote.isPlaceholderData,
  );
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
  const fare = selected?.breakdown.total ?? null;
  const total = fare !== null ? formatFare(fare) : null;
  const billableKm = selected?.billableDistanceKm ?? quote.data?.billableDistanceKm ?? null;
  const preview = paymentPreview.data ?? null;
  const availableBalance = preview
    ? preview.walletBalance
    : walletBalance.isError
      ? null
      : (walletBalance.data?.availableBalance ?? null);
  const onHold = walletBalance.data?.onHold ?? 0;
  const walletPart = preview
    ? preview.walletPart
    : availableBalance !== null && fare !== null
      ? Math.min(availableBalance, fare)
      : 0;
  const cashPart = preview ? preview.cashPart : fare !== null ? Math.max(0, fare - walletPart) : 0;
  const splitMode = preview
    ? preview.paymentSplitMode
    : availableBalance !== null && availableBalance > 0 && fare !== null && fare > 0
      ? availableBalance >= fare
        ? ('wallet' as const)
        : ('split' as const)
      : null;
  const canUseWallet =
    !quote.isPlaceholderData && (splitMode === 'wallet' || splitMode === 'split') && walletPart > 0;
  const showCreditsOption =
    ONLINE_PAYMENTS_ENABLED || (availableBalance !== null && availableBalance > 0) || onHold > 0;
  const savedNonWalletMode = loadLastPaymentMode();
  const defaultPaymentMode: BookingPaymentSelection =
    splitMode === 'wallet' && canUseWallet ? 'credits' : savedNonWalletMode;
  const activePaymentMode =
    paymentMode === 'credits' && !canUseWallet
      ? savedNonWalletMode
      : (paymentMode ?? defaultPaymentMode);
  const pendingMode = paymentDraft ?? activePaymentMode;
  const sheetSelection =
    pendingMode === 'credits' && !canUseWallet ? savedNonWalletMode : pendingMode;
  const usingCredits = activePaymentMode === 'credits';
  const needsSplitConfirmation =
    paymentMode === 'credits' &&
    confirmedSplit !== null &&
    (!canUseWallet ||
      confirmedSplit.walletPart !== walletPart ||
      confirmedSplit.cashPart !== cashPart);
  const openPayment = () => {
    setPaymentDraft(null);
    setSheet('payment');
  };
  const paymentPillMode =
    activePaymentMode === 'credits'
      ? {
          label: splitMode === 'split' ? t('payWith.walletPlusCashLabel') : t('wallet.credits'),
          hint:
            splitMode === 'split'
              ? t('payWith.walletSplitPreview', {
                  wallet: formatFare(walletPart),
                  cash: formatFare(cashPart),
                })
              : t('payWith.walletFullPreview', { wallet: formatFare(walletPart) }),
          icon: 'wallet' as const,
        }
      : activePaymentMode;
  const { bookOrder, isBooking } = useBookOrder({
    selected,
    goods,
    paymentMethod: activePaymentMode === 'credits' ? 'WALLET' : activePaymentMode.id,
    expectedWalletPart: activePaymentMode === 'credits' ? walletPart : null,
    billingGstin,
    onRequireGoods: () => setSheet('goods'),
    onWalletSplitReset: () => setPaymentMode(savedNonWalletMode),
  });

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
              onContactSupport={() => router.push('/support')}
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
          <ReviewPaymentButton mode={paymentPillMode} onPress={openPayment} />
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
              <AppView row className="items-baseline gap-1.5">
                {billableKm != null ? (
                  <AppText className="text-label-xs tabular-nums text-muted">
                    {t('trip.billableKm', { km: billableKm })}
                  </AppText>
                ) : null}
                <AppText className="text-heading-sm font-bold tabular-nums text-foreground">
                  {total}
                </AppText>
              </AppView>
            </AppView>
          ) : null}
        </AppView>
        {usingCredits && canUseWallet ? (
          <AppText className="mb-2.5 text-label-xs font-medium text-brand">
            {splitMode === 'split'
              ? t('payWith.walletSplitPreview', {
                  wallet: formatFare(walletPart),
                  cash: formatFare(cashPart),
                })
              : t('payWith.walletFullPreview', { wallet: formatFare(walletPart) })}
          </AppText>
        ) : null}
        <Button
          label={needsSplitConfirmation ? t('payWith.confirmUpdatedSplit') : ctaLabel}
          variant="primary"
          disabled={!selected || isQuoteRefreshing}
          loading={isBooking || isQuoteRefreshing}
          onPress={() => {
            if (isQuoteRefreshing) return;
            if (needsSplitConfirmation) openPayment();
            else bookOrder();
          }}
        />
      </AppView>

      <BookingPaymentSheet
        visible={isFocused && (sheet === 'payment' || reopenPayment === '1')}
        selection={sheetSelection}
        total={isQuoteRefreshing ? null : total}
        credits={
          showCreditsOption
            ? {
                availableBalance,
                onHold,
                splitMode,
                walletPart,
                cashPart,
                loading: walletBalance.isPending || paymentPreview.isPending,
                onAddMoney: ONLINE_PAYMENTS_ENABLED
                  ? () =>
                      router.push({
                        pathname: '/add-money',
                        params: { returnTo: 'review-booking' },
                      })
                  : undefined,
              }
            : undefined
        }
        onSelect={setPaymentDraft}
        onConfirm={(mode) => {
          if (mode !== 'credits') saveLastPaymentMode(mode);
          setPaymentMode(mode);
          setConfirmedSplit(mode === 'credits' ? { walletPart, cashPart } : null);
          closeSheet();
        }}
        onClose={closeSheet}
      />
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

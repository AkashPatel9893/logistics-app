import { useRef, type ComponentRef } from 'react';

import { AppBottomSheet } from '@/components/feedback';
import {
  AnimatedView,
  AppScrollView,
  FocusAwareStatusBar,
  useMapOverlayInset,
} from '@/components/layout';
import { AppPressable, AppText, AppView, Button, Icon } from '@/components/ui';
import { TripStatusStrip } from '@/features/orders';
import { useLayoutTransition } from '@/hooks/use-layout-transition';
import { useNow } from '@/hooks/use-now';
import { useTranslation } from '@/lib/i18n';
import { useWindowDimensions } from '@/services/native/native';
import { goBack, useIsFocused, useRouter } from '@/services/navigation';
import { DURATION, FadeIn, staggerDelay } from '@/theme/motion';
import { cn } from '@/utils/cn';
import { ApiError, getErrorMessage } from '@/utils/error';
import { formatFare, formatRoadDistance } from '@/utils/format';
import { useRoadRoute } from '@/queries/use-road-route';
import { useVehicleCatalog } from '@/queries/use-vehicle-catalog';
import { useTripStore } from '@/store';

import { RideOptionRow, RideOptionsSkeleton } from '../components/ride-option-row';
import { RouteSummaryCard } from '../components/route-summary-card';
import { TripRouteMap } from '../components/trip-route-map';
import { useVehicleOptionsQuote } from '../hooks/use-vehicle-options-quote';
import { useVehicleSheet } from '../hooks/use-vehicle-sheet';

const ADDRESS_ERROR_CODES = new Set(['LOCATION_NOT_SERVICEABLE', 'CROSS_MARKET_ROUTE']);

export function TripConfirmationScreen() {
  const isFocused = useIsFocused();
  const router = useRouter();
  const { t } = useTranslation();
  const { height: windowHeight } = useWindowDimensions();
  const footerInset = useMapOverlayInset();
  const layoutTransition = useLayoutTransition();
  const now = useNow(60_000);
  const { draft, maxDrops, quote, options, selected, selectVehicle, setPriority } =
    useVehicleOptionsQuote();
  const catalogQuery = useVehicleCatalog();
  const cargoByVehicleId = new Map(
    (catalogQuery.data ? [...catalogQuery.data.featured, ...catalogQuery.data.standard] : []).map(
      (v) => [v.id, v.cargoSizeCm] as const,
    ),
  );
  const isQuoteRefreshing = quote.isFetching || quote.isPlaceholderData;
  const isProceedDisabled = !selected || quote.isPending || isQuoteRefreshing;

  const midStopPoints = draft.midStops.flatMap((stop) => (stop.region ? [stop.region] : []));
  const routeKey = [draft.pickupRegion, ...midStopPoints, draft.dropRegion]
    .filter((p): p is NonNullable<typeof p> => p !== null)
    .map((p) => `${p.latitude},${p.longitude}`)
    .join('|');
  const road = useRoadRoute(
    `stops:${routeKey}`,
    draft.pickupRegion,
    draft.dropRegion,
    midStopPoints,
  );
  const canAddStop = draft.midStops.length + 1 < maxDrops;
  const swapPickupAndDrop = useTripStore((s) => s.swapPickupAndDrop);

  const scrollRef = useRef<ComponentRef<typeof AppScrollView>>(null);
  const sheet = useVehicleSheet({
    scrollRef,
    windowHeight,
    optionsCount: options.length,
    selectedId: selected?.vehicleId ?? null,
    isQuoteReady: !quote.isError && !quote.isPending,
  });

  // Show actual road distance (matching Google Maps & Driver app) alongside trip duration.
  const tripMinutes = (selected ?? options[0])?.tripMinutes ?? null;
  const fallbackBillableKm =
    (selected ?? options[0])?.billableDistanceKm ?? quote.data?.billableDistanceKm ?? null;
  const distanceLabel = formatRoadDistance(
    quote.data?.distanceKm ?? null,
    fallbackBillableKm,
    (km) => t('trip.billableKm', { km }),
  );
  const tripSummary = [
    distanceLabel,
    tripMinutes !== null ? t('trip.minTrip', { mins: tripMinutes }) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const handleContinue = () => {
    if (!selected || isQuoteRefreshing) return;
    selectVehicle(selected.vehicleId);
    router.push('/review-booking');
  };

  return (
    <AppView className="flex-1 bg-surface">
      <FocusAwareStatusBar style="dark" />

      <TripRouteMap
        pickup={draft.pickupRegion}
        drop={draft.dropRegion}
        midStops={midStopPoints}
        roadRoute={road.data}
        bottomInset={sheet.activeSheetHeight}
        sheetPosition={sheet.sheetPosition}
        routePaused={!isFocused}
        topContent={
          <RouteSummaryCard
            onBack={() => goBack(router)}
            pickup={{
              label: draft.pickupLabel,
              address: draft.pickupAddress,
              contactName: draft.pickupDetails?.contactName,
              contactPhone: draft.pickupDetails?.contactPhone,
            }}
            drop={{
              label: draft.dropLabel,
              address: draft.dropAddress,
              contactName: draft.dropDetails?.contactName,
              contactPhone: draft.dropDetails?.contactPhone,
            }}
            stopCount={draft.midStops.length}
            onSwap={swapPickupAndDrop}
            onEditLocations={() =>
              router.push({ pathname: '/add-stops', params: { mode: 'edit' } })
            }
            onAddStop={
              canAddStop
                ? () => router.push({ pathname: '/add-stops', params: { mode: 'add' } })
                : undefined
            }
          />
        }
      />

      <AppBottomSheet
        index={sheet.activeIndex}
        detents={sheet.detents}
        settleDuration={360}
        onIndexChange={sheet.handleIndexChange}
        onPositionChange={(event) => {
          sheet.handlePositionChange(event.nativeEvent.position);
        }}
        scrollCoordination={{ expand: 'handoff', collapse: 'handoff' }}
      >
        <AppView className="flex-1">
          <AppView
            onLayout={(event) => {
              const h = Math.round(event.nativeEvent.layout.height);
              if (h > 0) sheet.setHeaderHeight(h);
            }}
          >
            <AppView className="items-center pb-2 pt-2.5">
              <AppView className="h-1 w-9 rounded-full bg-border-strong/60" />
            </AppView>

            <TripStatusStrip />

            {/* The trip summary drops under the title when both don't fit on one line. */}
            <AppView
              row
              className="flex-wrap items-center justify-between gap-x-3 gap-y-0.5 px-4 pb-2.5 pt-1"
            >
              <AppText
                accessibilityRole="header"
                className="text-heading-sm font-bold tracking-[-0.4px] text-foreground"
              >
                {t('home.chooseVehicle')}
              </AppText>
              {tripSummary ? (
                <AppText className="text-label-sm text-muted">{tripSummary}</AppText>
              ) : null}
            </AppView>
          </AppView>

          <AppView className="relative flex-1">
            <AnimatedView
              pointerEvents={sheet.isPeeking ? 'none' : 'auto'}
              style={sheet.listAnimatedStyle}
              className="flex-1"
            >
              <AppScrollView
                ref={scrollRef}
                flex
                scrollEnabled={!sheet.isPeeking}
                scrollEventThrottle={16}
                onScroll={(event) => sheet.handleScroll(event.nativeEvent.contentOffset.y)}
                contentContainerStyle={{ paddingBottom: sheet.scrollPaddingBottom }}
                contentContainerClassName="pt-1.5"
              >
                <AppView
                  onLayout={(event) => {
                    const h = Math.round(event.nativeEvent.layout.height);
                    if (h > 0) sheet.setRowsHeight(h);
                  }}
                >
                  {quote.isPending ? (
                    <RideOptionsSkeleton />
                  ) : quote.isError ? (
                    <AppView className="items-center px-5 py-8">
                      <AppText className="text-center text-label-sm text-muted">
                        {getErrorMessage(quote.error)}
                      </AppText>
                      {quote.error instanceof ApiError &&
                      quote.error.code === 'CUSTOMER_BOOKING_BLOCKED' ? (
                        <Button
                          label={t('bookingBlocked.contactSupport')}
                          variant="primary"
                          size="sm"
                          className="mt-3"
                          onPress={() => router.push('/support')}
                        />
                      ) : quote.error instanceof ApiError &&
                        ADDRESS_ERROR_CODES.has(quote.error.code ?? '') ? (
                        <Button
                          label={t('trip.changeAddress')}
                          variant="ghost"
                          size="sm"
                          onPress={() => goBack(router)}
                        />
                      ) : (
                        <Button
                          label={t('common.tryAgain')}
                          variant="ghost"
                          size="sm"
                          onPress={() => quote.refetch()}
                        />
                      )}
                    </AppView>
                  ) : (
                    options.map((option, index) => (
                      <AnimatedView
                        key={option.vehicleId}
                        entering={FadeIn.duration(DURATION.enter).delay(staggerDelay(index))}
                        layout={layoutTransition}
                        onLayout={(event) => {
                          const { y, height } = event.nativeEvent.layout;
                          sheet.registerRowLayout(option.vehicleId, y, height);
                        }}
                      >
                        <RideOptionRow
                          option={option}
                          cargoSizeCm={cargoByVehicleId.get(option.vehicleId)}
                          isSelected={selected?.vehicleId === option.vehicleId}
                          now={now}
                          onPress={() => selectVehicle(option.vehicleId)}
                        />
                      </AnimatedView>
                    ))
                  )}
                </AppView>
              </AppScrollView>
            </AnimatedView>

            {sheet.canPeek && selected ? (
              <AnimatedView
                pointerEvents={sheet.isPeeking ? 'auto' : 'none'}
                style={sheet.peekCardAnimatedStyle}
                className="absolute inset-x-0 top-0 pt-1.5"
              >
                <RideOptionRow
                  option={selected}
                  cargoSizeCm={cargoByVehicleId.get(selected.vehicleId)}
                  isSelected
                  now={now}
                  onPress={sheet.expandFromPeek}
                />
              </AnimatedView>
            ) : null}
          </AppView>
        </AppView>
      </AppBottomSheet>

      <AppView
        onLayout={(event) => sheet.setFooterHeight(Math.round(event.nativeEvent.layout.height))}
        style={{ left: footerInset, right: footerInset }}
        className="absolute bottom-0 z-20 border-t border-divider bg-surface px-4 pb-safe-offset-3 pt-3"
      >
        {selected && (selected.priority.available || selected.priority.active) ? (
          <AppPressable
            onPress={() => setPriority(!selected.priority.active)}
            pressScale={0.99}
            accessibilityRole="switch"
            accessibilityState={{
              checked: Boolean(draft.priority && selected.priority.active),
            }}
            accessibilityLabel={t('trip.priorityMatching')}
            className="mb-3 flex-row items-center justify-between py-1"
          >
            <AppView row className="flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 pr-3">
              <Icon
                name="star.fill"
                size={16}
                tone={draft.priority && selected.priority.active ? 'brand' : 'muted'}
              />
              <AppText className="text-label-sm font-semibold text-foreground">
                {t('trip.priorityMatching')}
              </AppText>
            </AppView>
            <AppView
              center
              className={cn(
                'size-5 rounded-md border-2',
                draft.priority && selected.priority.active
                  ? 'border-brand bg-brand'
                  : 'border-border-strong bg-surface',
              )}
            >
              {draft.priority && selected.priority.active ? (
                <Icon name="checkmark" size={12} tone="brand-foreground" />
              ) : null}
            </AppView>
          </AppPressable>
        ) : null}

        <Button
          label={
            selected ? t('trip.proceedWithVehicle', { vehicle: selected.name }) : t('common.next')
          }
          variant="primary"
          align="between"
          disabled={isProceedDisabled}
          loading={Boolean(selected) && isQuoteRefreshing}
          accessibilityLabel={
            selected
              ? `${t('trip.proceedWithVehicle', { vehicle: selected.name })}, ${formatFare(selected.breakdown.total)}`
              : t('common.next')
          }
          onPress={handleContinue}
          className="pl-5 pr-2.5"
          textClassName="text-label-lg font-bold"
          rightIcon={
            <AppView
              center
              className={cn(
                'size-9 shrink-0 rounded-full',
                isProceedDisabled ? 'bg-disabled-fg/15' : 'bg-brand-foreground/20',
              )}
            >
              <Icon
                name="arrow.right"
                size={18}
                tone={isProceedDisabled ? 'disabled-fg' : 'brand-foreground'}
              />
            </AppView>
          }
        />
      </AppView>
    </AppView>
  );
}

import { useEffect, useRef, useState, type ComponentRef } from 'react';

import { AppBottomSheet, type Detent } from '@/components/feedback';
import { AnimatedView, AppScrollView, FocusAwareStatusBar } from '@/components/layout';
import { AppPressable, AppText, AppView, Button, Icon } from '@/components/ui';
import { TripStatusStrip } from '@/features/orders';
import { useLayoutTransition } from '@/hooks/use-layout-transition';
import { useNow } from '@/hooks/use-now';
import { useWindowDimensions } from '@/services/native/native';
import { goBack, useIsFocused, useRouter } from '@/services/navigation';
import { DURATION, FadeIn, staggerDelay, useSharedValue } from '@/theme/motion';
import { cn } from '@/utils/cn';
import { ApiError, getErrorMessage } from '@/utils/error';
import { formatFare } from '@/utils/format';
import { useRoadRoute } from '@/queries/use-road-route';
import { useTripStore } from '@/store';

import { RideOptionRow, RideOptionsSkeleton } from '../components/ride-option-row';
import { RouteSummaryCard } from '../components/route-summary-card';
import { TripRouteMap } from '../components/trip-route-map';
import { useVehicleOptionsQuote } from '../hooks/use-vehicle-options-quote';

const ADDRESS_ERROR_CODES = new Set(['LOCATION_NOT_SERVICEABLE', 'CROSS_MARKET_ROUTE']);
const SHEET_CHROME_ESTIMATE = 74;
const ROW_HEIGHT_ESTIMATE = 88;

export function TripConfirmationScreen() {
  const isFocused = useIsFocused();
  const router = useRouter();
  const { height: windowHeight } = useWindowDimensions();
  const layoutTransition = useLayoutTransition();
  const now = useNow(60_000);
  const { draft, maxDrops, quote, options, selected, selectVehicle, setPriority } =
    useVehicleOptionsQuote();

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

  const [headerHeight, setHeaderHeight] = useState(SHEET_CHROME_ESTIMATE);
  const [rowsHeight, setRowsHeight] = useState<number | null>(null);
  const [footerHeight, setFooterHeight] = useState(88);
  const [selectedRowHeight, setSelectedRowHeight] = useState(ROW_HEIGHT_ESTIMATE);

  const restCap = Math.round(windowHeight * 0.55);
  const expandCap = Math.round(windowHeight * 0.9);
  const fallbackRowsHeight = Math.max(1, options.length) * ROW_HEIGHT_ESTIMATE + 12;
  const totalNeededHeight = headerHeight + (rowsHeight ?? fallbackRowsHeight) + footerHeight + 8;

  const canPeek = !quote.isError && !quote.isPending && options.length > 1;
  const peekHeight = Math.min(restCap - 40, headerHeight + selectedRowHeight + footerHeight + 16);
  const canExpand = !quote.isError && !quote.isPending && totalNeededHeight > restCap + 16;
  const expandedHeight = Math.min(expandCap, totalNeededHeight);
  const restingSheetHeight = canExpand ? restCap : Math.min(restCap, totalNeededHeight);

  const detents: Detent[] = (() => {
    if (!canPeek) return [restingSheetHeight];
    if (canExpand) return [peekHeight, restCap, expandedHeight];
    return [peekHeight, restingSheetHeight];
  })();

  const defaultIndex = canPeek ? 1 : 0;
  const [sheetIndex, setSheetIndex] = useState(defaultIndex);
  // The quote is usually still loading on the first render (one snap only, index 0). When the
  // vehicles arrive the one-card peek snap is added in front, so move to the middle snap then,
  // or the sheet would open showing a single card. Adjusted while rendering, not in an effect,
  // so it never paints the peek first.
  const [hadPeek, setHadPeek] = useState(canPeek);
  if (canPeek !== hadPeek) {
    setHadPeek(canPeek);
    if (canPeek) setSheetIndex(1);
  }
  const activeIndex = Math.min(sheetIndex, detents.length - 1);
  const activeSheetHeight =
    typeof detents[activeIndex] === 'number' ? detents[activeIndex] : restingSheetHeight;
  const sheetPosition = useSharedValue(activeSheetHeight);

  useEffect(() => {
    sheetPosition.set(activeSheetHeight);
  }, [activeSheetHeight, sheetPosition]);

  const scrollRef = useRef<ComponentRef<typeof AppScrollView>>(null);
  const rowLayoutsRef = useRef<Record<string, { y: number; height: number }>>({});

  const selectedId = selected?.vehicleId ?? null;
  useEffect(() => {
    if (!selectedId) return;
    const layout = rowLayoutsRef.current[selectedId];
    if (!layout) return;
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, activeIndex === 0 ? layout.y : layout.y - 8),
        animated: true,
      });
    }, 60);
    return () => clearTimeout(timer);
  }, [selectedId, activeIndex, options.length]);

  // "4.2 km · 12 min trip", like the header of a ride list.
  const tripMinutes = (selected ?? options[0])?.tripMinutes ?? null;
  const distanceKm = quote.data?.distanceKm ?? null;
  const tripSummary = [
    distanceKm !== null && `${distanceKm < 10 ? distanceKm.toFixed(1) : Math.round(distanceKm)} km`,
    tripMinutes !== null && `${tripMinutes} min trip`,
  ]
    .filter(Boolean)
    .join(' · ');

  const handleContinue = () => {
    if (!selected) return;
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
        bottomInset={activeSheetHeight}
        sheetPosition={sheetPosition}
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
        index={activeIndex}
        detents={detents}
        settleDuration={380}
        onIndexChange={(next) => setSheetIndex(next)}
        onPositionChange={(event) => {
          sheetPosition.set(event.nativeEvent.position);
        }}
        scrollCoordination={{ expand: 'handoff', collapse: 'handoff' }}
      >
        <AppView className="flex-1">
          <AppView
            onLayout={(event) => {
              const h = Math.round(event.nativeEvent.layout.height);
              if (h > 0) setHeaderHeight(h);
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
                Choose a vehicle
              </AppText>
              {tripSummary ? (
                <AppText className="text-label-sm text-muted">{tripSummary}</AppText>
              ) : null}
            </AppView>
          </AppView>

          <AppScrollView
            ref={scrollRef}
            flex
            contentContainerStyle={{ paddingBottom: footerHeight + 8 }}
            contentContainerClassName="pt-1.5"
          >
            <AppView
              onLayout={(event) => {
                const h = Math.round(event.nativeEvent.layout.height);
                if (h > 0) setRowsHeight(h);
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
                  ADDRESS_ERROR_CODES.has(quote.error.code ?? '') ? (
                    <Button
                      label="Change address"
                      variant="ghost"
                      size="sm"
                      onPress={() => goBack(router)}
                    />
                  ) : (
                    <Button
                      label="Try again"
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
                      rowLayoutsRef.current[option.vehicleId] = { y, height };
                      if (option.vehicleId === selectedId && height > 0) {
                        setSelectedRowHeight(Math.round(height));
                      }
                    }}
                  >
                    <RideOptionRow
                      option={option}
                      isSelected={selected?.vehicleId === option.vehicleId}
                      now={now}
                      onPress={() => selectVehicle(option.vehicleId)}
                    />
                  </AnimatedView>
                ))
              )}
            </AppView>
          </AppScrollView>
        </AppView>
      </AppBottomSheet>

      <AppView
        onLayout={(event) => setFooterHeight(Math.round(event.nativeEvent.layout.height))}
        className="absolute inset-x-0 bottom-0 z-20 border-t border-divider bg-surface px-4 pb-safe-offset-3 pt-3"
      >
        {selected && (selected.priority.available || selected.priority.active) ? (
          <AppPressable
            onPress={() => setPriority(!selected.priority.active)}
            pressScale={0.99}
            accessibilityRole="switch"
            accessibilityState={{
              checked: Boolean(draft.priority && selected.priority.active),
            }}
            accessibilityLabel="Priority booking"
            className="mb-3 flex-row items-center justify-between py-1"
          >
            <AppView row className="flex-1 items-center gap-2.5 pr-3">
              <Icon
                name="star.fill"
                size={16}
                tone={draft.priority && selected.priority.active ? 'brand' : 'muted'}
              />
              <AppText className="text-label-sm font-semibold text-foreground">
                Priority matching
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
          label={selected ? `Proceed with ${selected.name}` : 'Next'}
          variant="primary"
          align="between"
          disabled={!selected || quote.isPending}
          accessibilityLabel={
            selected
              ? `Proceed with ${selected.name}, ${formatFare(selected.breakdown.total)}`
              : 'Next'
          }
          onPress={handleContinue}
          className="pl-5 pr-2.5"
          textClassName="text-label-lg font-bold"
          rightIcon={
            <AppView
              center
              className={cn(
                'size-9 shrink-0 rounded-full',
                !selected || quote.isPending ? 'bg-disabled-fg/15' : 'bg-inverse-foreground/20',
              )}
            >
              <Icon
                name="arrow.right"
                size={18}
                tone={!selected || quote.isPending ? 'disabled-fg' : 'inverse-foreground'}
              />
            </AppView>
          }
        />
      </AppView>
    </AppView>
  );
}

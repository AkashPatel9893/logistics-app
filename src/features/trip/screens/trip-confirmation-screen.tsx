import { AnimatedView, AppScrollView, FocusAwareStatusBar } from '@/components/layout';
import { AppPressable, AppText, AppView, Button, Icon } from '@/components/ui';
import { TripStatusStrip } from '@/features/orders';
import { useLayoutTransition } from '@/hooks/use-layout-transition';
import { useNow } from '@/hooks/use-now';
import { useWindowDimensions } from '@/services/native/native';
import { goBack, useRouter } from '@/services/navigation';
import { DURATION, FadeIn, staggerDelay } from '@/theme/motion';
import { cn } from '@/utils/cn';
import { ApiError, getErrorMessage } from '@/utils/error';
import { formatFare } from '@/utils/format';

import { useRoadRoute } from '../api/use-route-queries';
import { RideOptionRow, RideOptionsSkeleton } from '../components/ride-option-row';
import { TripRouteMap } from '../components/trip-route-map';
import { useVehicleOptionsQuote } from '../hooks/use-vehicle-options-quote';

const ADDRESS_ERROR_CODES = new Set(['LOCATION_NOT_SERVICEABLE', 'CROSS_MARKET_ROUTE']);

export function TripConfirmationScreen() {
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
  const maxListHeight = Math.max(180, Math.round(windowHeight * 0.55) - 150);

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
        pickupLabel={draft.pickupLabel}
        dropLabel={draft.dropLabel}
        stopCount={draft.midStops.length}
        onBack={() => goBack(router)}
        onEditLocations={() => router.push({ pathname: '/add-stops', params: { mode: 'edit' } })}
        onAddStop={
          canAddStop
            ? () => router.push({ pathname: '/add-stops', params: { mode: 'add' } })
            : undefined
        }
      />

      <AppView className="-mt-5 rounded-t-[20px] bg-surface shadow-card">
        <AppView className="items-center pt-2.5 pb-2">
          <AppView className="h-1 w-10 rounded-full bg-border-strong/60" />
        </AppView>

        <TripStatusStrip />

        <AppView className="items-center border-b-[2px] border-gray-200 px-5 pb-4">
          <AppText
            accessibilityRole="header"
            className="text-[20px] font-bold tracking-[-0.2px] text-foreground"
          >
            Choose a vehicle
          </AppText>
        </AppView>

        <AppScrollView
          flex={false}
          style={{ maxHeight: maxListHeight }}
          contentContainerClassName="py-2"
        >
          {quote.isPending ? (
            <RideOptionsSkeleton />
          ) : quote.isError ? (
            <AppView className="items-center px-5 py-8">
              <AppText className="text-center text-[13px] text-muted">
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
        </AppScrollView>

        <AppView className="border-t border-divider bg-surface px-5 pb-safe-offset-3 pt-3">
          {selected && (selected.priority.available || selected.priority.active) ? (
            <AppPressable
              onPress={() => setPriority(!selected.priority.active)}
              pressScale={0.99}
              accessibilityRole="switch"
              accessibilityState={{ checked: Boolean(draft.priority && selected.priority.active) }}
              accessibilityLabel="Priority booking"
              className="mb-3 flex-row items-center justify-between py-1"
            >
              <AppView row className="flex-1 items-center gap-2.5 pr-3">
                <Icon
                  name="star.fill"
                  size={16}
                  tone={draft.priority && selected.priority.active ? 'brand' : 'muted'}
                />
                <AppText className="text-[14px] font-semibold text-foreground">
                  Priority matching
                </AppText>
              </AppView>
              <AppView
                center
                className={cn(
                  'size-5 rounded-md border-[1.5px]',
                  draft.priority && selected.priority.active
                    ? 'border-brand bg-brand'
                    : 'border-border-strong',
                )}
              >
                {draft.priority && selected.priority.active ? (
                  <Icon name="checkmark" size={12} tone="brand-foreground" weight="bold" />
                ) : null}
              </AppView>
            </AppPressable>
          ) : null}

          <AppPressable
            onPress={handleContinue}
            disabled={!selected}
            pressScale={0.985}
            accessibilityRole="button"
            accessibilityLabel={
              selected
                ? `Confirm ${selected.name} for ${formatFare(selected.breakdown.total)}`
                : 'Choose a vehicle'
            }
            accessibilityState={{ disabled: !selected }}
            className={cn(
              'mb-1 h-[54px] flex-row items-center justify-center rounded-md px-5',
              selected ? 'bg-brand' : 'bg-surface-muted',
            )}
          >
            <AppText
              numberOfLines={1}
              className={cn(
                'text-[18px] font-bold',
                selected ? 'text-brand-foreground' : 'text-muted',
              )}
            >
              {selected ? `Next` : 'Choose a vehicle'}
            </AppText>
          </AppPressable>
        </AppView>
      </AppView>
    </AppView>
  );
}

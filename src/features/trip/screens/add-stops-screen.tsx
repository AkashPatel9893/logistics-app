import {
  DROP_PIN_COLOR,
  MapPin as PinShape,
  PICKUP_PIN_COLOR,
  StopPin,
} from '@/components/media/map-pin';
import { FocusAwareStatusBar, useAppSafeAreaInsets } from '@/components/layout';
import {
  AnimatedRoutePolyline,
  AppMapCamera,
  AppMapMarker,
  AppMapPolyline,
  AppMapView,
} from '@/components/media';
import { AppPressable, AppView, Icon } from '@/components/ui';
import { useThemeColor } from '@/theme/use-theme-color';
import { useWindowDimensions } from '@/services/native/native';
import { goBack, useIsFocused, useLocalSearchParams, useRouter } from '@/services/navigation';
import { useAppRules } from '@/features/trip/api/use-catalog-queries';
import { draftStops, useAuthStore, useTripStore } from '@/store';
import { locationSearchHref } from '@/services/navigation/map-picker-route';

import { StopsSheet } from '../components/stops-sheet';
import { useDraftStopsLifecycle } from '../hooks/use-draft-stops-lifecycle';
import { useStopsRouteMap } from '../hooks/use-stops-route-map';

function MapPin({
  kind,
  number,
  color,
}: {
  kind: 'pickup' | 'stop' | 'final';
  number?: number;
  color: string;
}) {
  if (kind === 'pickup') return <PinShape color={PICKUP_PIN_COLOR} arrow="up" />;
  if (kind === 'final') return <PinShape color={DROP_PIN_COLOR} arrow="down" />;
  return <StopPin number={number ?? 1} color={color} />;
}

export function AddStopsScreen() {
  const isFocused = useIsFocused();
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: 'add' | 'edit' }>();
  const maxDrops = useAppRules().maxOrderStops - 1;
  const draft = useTripStore((s) => s.draft);
  const user = useAuthStore((s) => s.user);
  const stops = draftStops(draft);

  useDraftStopsLifecycle(mode, maxDrops);

  const canConfirm =
    stops.length > 0 && stops.every((s) => s.region !== null && s.details !== null);
  const {
    cameraRef,
    points,
    pointsKey,
    line,
    isRoadLine,
    bounds,
    mapPadding,
    trackMarkers,
    bottomOverlay,
    setTopOverlay,
    setBottomOverlay,
    fitMap,
  } = useStopsRouteMap(draft.pickupRegion, stops, canConfirm);
  const routeColor = useThemeColor('brand');
  const { height: windowHeight } = useWindowDimensions();
  const insets = useAppSafeAreaInsets();
  // The map frames the route below the floating back button.
  const BACK_SIZE = 48;
  const backTop = insets.top + 8;

  const pickupContact = [
    draft.pickupDetails?.contactName ?? user?.name,
    draft.pickupDetails?.contactPhone ?? user?.phone,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <AppView className="flex-1 bg-grouped">
      <FocusAwareStatusBar style="dark" />
      <AppMapView className="absolute inset-0">
        {bounds ? (
          <AppMapCamera ref={cameraRef} initialViewState={{ bounds, padding: mapPadding }} />
        ) : null}
        {line && isRoadLine ? (
          // The same drawing animation as Trip confirmation's map.
          <AnimatedRoutePolyline
            key={`route:${pointsKey}`}
            coordinates={line}
            strokeColor={routeColor}
            strokeWidth={5}
            paused={!isFocused}
          />
        ) : line ? (
          <AppMapPolyline
            key={`route:${pointsKey}:straight`}
            coordinates={line}
            strokeColor={routeColor}
            strokeWidth={3}
            dashed
          />
        ) : null}
        {points.map((p) => (
          <AppMapMarker
            key={`${p.kind}:${p.number ?? 0}`}
            coordinate={p.point}
            tracksViewChanges={trackMarkers}
          >
            <MapPin kind={p.kind} number={p.number} color={routeColor} />
          </AppMapMarker>
        ))}
      </AppMapView>

      <AppPressable
        onPress={() => goBack(router)}
        pressScale={0.92}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel="Back"
        onLayout={() => setTopOverlay(backTop + BACK_SIZE)}
        style={{ top: backTop, width: BACK_SIZE, height: BACK_SIZE }}
        className="absolute left-4 items-center justify-center rounded-full bg-surface shadow-search"
      >
        <Icon name="chevron.left" size={22} tone="foreground" />
      </AppPressable>

      {bounds ? (
        <AppPressable
          onPress={fitMap}
          accessibilityRole="button"
          accessibilityLabel="Show the whole route"
          className="absolute right-4 size-11 items-center justify-center rounded-full bg-surface shadow-floating"
          style={{ bottom: bottomOverlay + 12 }}
        >
          <Icon name="scope" size={20} tone="foreground" />
        </AppPressable>
      ) : null}

      <StopsSheet
        mode={mode}
        draft={draft}
        stops={stops}
        maxDrops={maxDrops}
        pickupContact={pickupContact}
        listMaxHeight={Math.round(windowHeight * 0.42)}
        canConfirm={canConfirm}
        onLayoutHeight={setBottomOverlay}
        onPressPickup={() =>
          router.push(locationSearchHref({ kind: 'pickup', returnTo: 'add-stops' }))
        }
        onPressStop={(index) => router.push(locationSearchHref({ stopIndex: index }))}
        onMoveStop={(from, to) => useTripStore.getState().moveStop(from, to)}
        onRemoveStop={(index) => useTripStore.getState().removeStop(index)}
        onAddStop={() => useTripStore.getState().addStop()}
        onConfirm={() => (mode ? goBack(router) : router.push('/trip-confirmation'))}
      />
    </AppView>
  );
}

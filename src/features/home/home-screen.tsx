import { useFloatingTabBarInset } from '@/components/floating-tab-bar';
import {
  AppRefreshControl,
  AppScrollView,
  AppView,
  FocusAwareStatusBar,
  StatusBarScrim,
  useStatusBarScrim,
} from '@/components/ui';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { useActiveRidesInset } from '@/features/orders/components/active-rides-dock';
import { Animated } from '@/lib/motion';
import { useNearbyEtas, useOfferBanners, useOrders, useVehicleCatalog } from '@/queries';
import { useTripStore } from '@/stores';

import { HomeFooter } from './components/home-footer';
import { HowItWorksSheet } from './components/how-it-works-sheet';
import { HomeHeaderBanner } from './components/home-header-banner';
import { LocationOffBanner } from './components/location-off-banner';
import { OfferBannerCarousel } from './components/offer-banner-carousel';
import { RecentActivity } from './components/recent-activity';
import { VehicleSelectionGrid } from './components/vehicle-selection-grid';
import { useHomeBooking } from './hooks/use-home-booking';
import { useHomeLocation } from './hooks/use-home-location';
import { useLocationStatus } from './hooks/use-location-status';
import { useRecentDrops } from './hooks/use-recent-drops';

const AnimatedAppScrollView = Animated.createAnimatedComponent(AppScrollView);

export function HomeScreen() {
  const activeRidesInset = useActiveRidesInset();
  const tabBarInset = useFloatingTabBarInset();
  const scrim = useStatusBarScrim();
  const catalogQuery = useVehicleCatalog();
  const bannersQuery = useOfferBanners();
  const ordersQuery = useOrders();
  const catalog = catalogQuery.data;
  const pickupRegion = useTripStore((s) => s.draft.pickupRegion);
  const etasQuery = useNearbyEtas(pickupRegion);
  const banners = bannersQuery.data ?? [];
  // Pull to refresh: the vehicle catalog, the offer banners and the active rides dock.
  const { refreshing, refresh } = usePullToRefresh();
  const onRefresh = () =>
    void refresh(() =>
      Promise.all([
        catalogQuery.refetch({ throwOnError: true }),
        bannersQuery.refetch({ throwOnError: true }),
        ordersQuery.refetch({ throwOnError: true }),
      ]),
    );
  const { pickupLabel, pickupAddress, isLocating, isLocationUnavailable, refreshLocation } =
    useHomeLocation();
  const { locationIssue, fixLocation } = useLocationStatus(isLocating);
  const { recentDrops } = useRecentDrops();
  const { startBooking, selectRecentDrop, selectVehicle, openPickupSelector, selectOfferBanner } =
    useHomeBooking({ isPickupUnavailable: isLocationUnavailable });

  return (
    <AppView className="relative flex-1 bg-background">
      <FocusAwareStatusBar style="light" />
      <AnimatedAppScrollView
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ paddingBottom: tabBarInset + 16 + activeRidesInset }}
        onScroll={scrim.scrollHandler}
        scrollEventThrottle={16}
      >
        <HomeHeaderBanner
          pickupLabel={pickupLabel}
          pickupAddress={pickupAddress}
          isLoadingLocation={isLocating}
          isLocationUnavailable={isLocationUnavailable}
          onPress={openPickupSelector}
          onPressDrop={() => startBooking()}
        />
        {locationIssue ? (
          <LocationOffBanner reason={locationIssue} onPress={() => fixLocation(refreshLocation)} />
        ) : null}
        <OfferBannerCarousel banners={banners} onSelectBanner={selectOfferBanner} />
        <VehicleSelectionGrid
          catalog={catalog}
          etas={etasQuery.data}
          onSelectVehicle={selectVehicle}
        />
        <RecentActivity recentDrops={recentDrops} onSelectDrop={selectRecentDrop} />
        <HomeFooter />
      </AnimatedAppScrollView>
      <StatusBarScrim scrollY={scrim.scrollY} fadeDistance={scrim.fadeDistance} />
      <HowItWorksSheet />
    </AppView>
  );
}

import { useFloatingTabBarInset } from '@/components/layout/floating-tab-bar';
import { AppRefreshControl } from '@/components/feedback';
import {
  AppScrollView,
  FocusAwareStatusBar,
  StatusBarScrim,
  useStatusBarScrim,
} from '@/components/layout';
import { AppView } from '@/components/ui';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { useProfileQuery } from '@/features/auth';
import { useActiveRidesInset, useOrders } from '@/features/orders';
import { useRouter } from '@/services/navigation';
import { Animated } from '@/theme/motion';

import { useNearbyVehicles, useOfferBanners } from '@/features/trip';
import { useVehicleCatalog } from '@/queries/use-vehicle-catalog';
import { catalogApi } from '@/services/api/catalog';
import { useAuthStore } from '@/store';

import { BookingBlockedBanner } from '../components/booking-blocked-banner';

import { HomeFooter } from '../components/home-footer';
import { useHowItWorksContent } from '../api/use-content-queries';
import { HowItWorksSheet } from '../components/how-it-works-sheet';
import { HomeHeaderBanner } from '../components/home-header-banner';
import { LocationOffBanner } from '../components/location-off-banner';
import { OfferBannerCarousel } from '../components/offer-banner-carousel';
import { RecentActivity } from '../components/recent-activity';
import { VehicleSelectionGrid } from '../components/vehicle-selection-grid';
import { useHomeBooking } from '../hooks/use-home-booking';
import { useHomeLocation } from '../hooks/use-home-location';
import { useLocationStatus } from '../hooks/use-location-status';
import { useRecentDrops } from '../hooks/use-recent-drops';

const AnimatedAppScrollView = Animated.createAnimatedComponent(AppScrollView);

export function HomeScreen() {
  const router = useRouter();
  const activeRidesInset = useActiveRidesInset();
  const tabBarInset = useFloatingTabBarInset();
  const scrim = useStatusBarScrim();
  const profileQuery = useProfileQuery();
  const catalogQuery = useVehicleCatalog();
  const howItWorks = useHowItWorksContent();
  const bannersQuery = useOfferBanners();
  const ordersQuery = useOrders();
  const user = useAuthStore((s) => s.user);
  const userName = user?.name ?? '';
  const isBookingBlocked = Boolean(profileQuery.data?.bookingBlocked ?? user?.bookingBlocked);
  const catalog = catalogQuery.data;
  const banners = bannersQuery.data ?? [];
  const {
    pickupLabel,
    pickupAddress,
    pickupRegion,
    isLocating,
    isLocationUnavailable,
    refreshLocation,
  } = useHomeLocation();
  const nearbyQuery = useNearbyVehicles(pickupRegion);
  const { refreshing, refresh } = usePullToRefresh();
  const onRefresh = () =>
    void refresh(() =>
      Promise.all([
        profileQuery.refetch(),
        catalogQuery.refetch({ throwOnError: true }),
        bannersQuery.refetch({ throwOnError: true }),
        ordersQuery.refetch({ throwOnError: true }),
        ...(pickupRegion ? [nearbyQuery.refetch()] : []),
      ]),
    );
  const { locationIssue, fixLocation } = useLocationStatus(isLocating);
  const { recentDrops } = useRecentDrops();
  const { startBooking, selectRecentDrop, selectVehicle, openPickupSelector, selectOfferBanner } =
    useHomeBooking({ isPickupUnavailable: isLocationUnavailable, isBookingBlocked });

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
          userName={userName}
          pickupLabel={pickupLabel}
          pickupAddress={pickupAddress}
          isLoadingLocation={isLocating}
          isLocationUnavailable={isLocationUnavailable}
          onPress={openPickupSelector}
          onPressDrop={() => startBooking()}
        />
        {isBookingBlocked ? (
          <BookingBlockedBanner onContactSupport={() => router.push('/support')} />
        ) : null}
        {locationIssue ? (
          <LocationOffBanner reason={locationIssue} onPress={() => fixLocation(refreshLocation)} />
        ) : null}
        <RecentActivity recentDrops={recentDrops} onSelectDrop={selectRecentDrop} />
        <VehicleSelectionGrid
          catalog={catalog}
          nearby={nearbyQuery.data}
          onSelectVehicle={selectVehicle}
        />
        <OfferBannerCarousel
          banners={banners}
          onSelectBanner={selectOfferBanner}
          onTrackBanner={(bannerId, event) => catalogApi.trackBanner(bannerId, event)}
        />
        <HomeFooter />
      </AnimatedAppScrollView>
      <StatusBarScrim scrollY={scrim.scrollY} fadeDistance={scrim.fadeDistance} />
      <HowItWorksSheet content={howItWorks.data ?? null} contentPending={howItWorks.isPending} />
    </AppView>
  );
}

import { AppSpinner } from '@/components/feedback';
import { AnimatedView, FocusAwareStatusBar } from '@/components/layout';
import { AppText, AppView, Button, Icon } from '@/components/ui';
import {
  DriverInfo,
  TrackingHeader,
  TrackingMap,
  TrackingSheet,
  useTrackingSheetHeight,
  TrackingTimeline,
  ORDER_STAGE_HEADLINE,
} from '@/features/orders';

import { DURATION, FadeIn } from '@/theme/motion';

import { DeliveryOtpCard } from '../components/delivery-otp-card';
import { useSharedTrackingScreen } from '../hooks/use-shared-tracking-screen';

export function SharedTrackingScreen() {
  const sheetHeight = useTrackingSheetHeight();
  const {
    tracking,
    map,
    isPending,
    isFetching,
    errorMessage,
    refetch,
    isOnTheWay,
    callDriver,
    close,
  } = useSharedTrackingScreen();

  if (isPending) {
    return (
      <AppView center className="flex-1 bg-canvas">
        <FocusAwareStatusBar />
        <AppSpinner size="large" tone="brand" />
      </AppView>
    );
  }

  if (!tracking) {
    return (
      <AppView center className="flex-1 bg-canvas px-8">
        <FocusAwareStatusBar />
        <Icon name="lock.fill" size={28} tone="icon-subtle" />
        <AppText className="mt-3 text-center text-label-lg font-bold text-foreground">
          {errorMessage}
        </AppText>
        <AppText className="mt-1 text-center text-label-sm text-muted">
          Ask the sender to share a new tracking link.
        </AppText>
        <Button
          label="Try again"
          className="mt-6 self-stretch"
          loading={isFetching}
          onPress={() => refetch()}
        />
        <Button label="Close" variant="ghost" className="mt-2 self-stretch" onPress={close} />
      </AppView>
    );
  }

  const { status, driver } = tracking;
  const routeSubtitle =
    tracking.pickupLabel && tracking.dropLabel
      ? `${tracking.pickupLabel} → ${tracking.dropLabel}`
      : tracking.dropLabel;

  return (
    <AppView className="flex-1 bg-canvas">
      <FocusAwareStatusBar style={map ? 'light' : undefined} />
      <TrackingHeader
        onBack={close}
        title={tracking.senderName ? `Package from ${tracking.senderName}` : 'Shared delivery'}
      />
      {map ? (
        <TrackingMap map={map} vehicleName={tracking.vehicleName} bottomInset={sheetHeight} />
      ) : (
        <AppView
          style={{ paddingBottom: sheetHeight }}
          className="flex-1 items-center justify-center bg-surface-muted px-8"
        >
          <Icon
            name={status === 'delivered' ? 'checkmark.circle.fill' : 'box.truck.fill'}
            size={36}
            tone={status === 'delivered' ? 'success' : 'brand'}
          />
          <AppText className="mt-3 text-center text-label-sm font-semibold text-muted">
            {status === 'delivered'
              ? 'Package delivered'
              : 'Live map appears once your package is picked up'}
          </AppText>
        </AppView>
      )}

      <TrackingSheet>
        <AppText className="text-label-xs font-bold uppercase tracking-widest text-subtle">
          Receiver · Order #{tracking.orderNumber}
        </AppText>
        <AnimatedView key={status} entering={FadeIn.duration(DURATION.enter)}>
          <AppText className="mt-1 text-heading-xs font-bold text-foreground">
            {ORDER_STAGE_HEADLINE[status]}
          </AppText>
          {routeSubtitle ? (
            <AppText numberOfLines={1} className="mt-1 text-label-sm text-muted">
              {routeSubtitle}
            </AppText>
          ) : null}
        </AnimatedView>

        {tracking.deliveryOtp && status !== 'delivered' && status !== 'cancelled' ? (
          <DeliveryOtpCard otp={tracking.deliveryOtp} />
        ) : null}

        {status !== 'cancelled' ? (
          <DriverInfo
            driver={driver}
            onCall={isOnTheWay && driver?.phone ? callDriver : undefined}
          />
        ) : null}
        <TrackingTimeline stage={status} />
      </TrackingSheet>
    </AppView>
  );
}

import { AppSpinner } from '@/components/feedback';
import { AnimatedView, FocusAwareStatusBar } from '@/components/layout';
import { AppText, AppView, Button, Icon, StatusTag } from '@/components/ui';
import {
  DriverInfo,
  ORDER_STAGE_HEADLINE,
  TrackingHeader,
  TrackingMap,
  TrackingSheet,
  TrackingTimeline,
  useTrackingSheetHeight,
} from '@/features/orders';
import { DURATION, FadeIn } from '@/theme/motion';
import { formatDateTime } from '@/utils/format';

import { DeliveryOtpCard } from '../components/delivery-otp-card';
import { useSharedTrackingScreen } from '../hooks/use-shared-tracking-screen';

function formatDeliveredAt(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? formatDateTime(parsed) : null;
}

function SharedVehicleCard({ vehicleName }: { vehicleName: string }) {
  return (
    <AppView row className="mt-4 items-center gap-3 rounded-2xl bg-surface-muted p-4">
      <AppView center className="size-11 shrink-0 rounded-full bg-brand-tint">
        <Icon name="box.truck.fill" size={20} tone="brand" />
      </AppView>
      <AppView className="flex-1">
        <AppText numberOfLines={1} className="text-label-md font-bold text-foreground">
          {vehicleName}
        </AppText>
        <AppText className="mt-0.5 text-label-sm text-muted">Assigned delivery vehicle</AppText>
      </AppView>
    </AppView>
  );
}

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
  const isFinished =
    status === 'delivered' || status === 'cancelled' || status === 'delivery_failed';
  const deliveredWhen = status === 'delivered' ? formatDeliveredAt(tracking.deliveredAt) : null;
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
          <AppView row className="mt-1 flex-wrap items-center justify-between gap-2">
            <AppText className="text-heading-xs font-bold text-foreground">
              {ORDER_STAGE_HEADLINE[status]}
            </AppText>
            {!isFinished && tracking.etaMinutes != null ? (
              <StatusTag label={`~${tracking.etaMinutes} min away`} tone="brand" icon="clock" />
            ) : null}
          </AppView>
          {deliveredWhen ? (
            <AppText className="mt-1 text-label-sm text-muted">
              Delivered on {deliveredWhen}
            </AppText>
          ) : null}
          {routeSubtitle ? (
            <AppText numberOfLines={1} className="mt-1 text-label-sm text-muted">
              {routeSubtitle}
            </AppText>
          ) : null}
        </AnimatedView>

        {!isFinished && tracking.driverLocation?.stale ? (
          <AppView row className="mt-3 items-center gap-2 rounded-xl bg-surface-muted px-3 py-2">
            <Icon name="clock" size={14} tone="icon-subtle" />
            <AppText className="flex-1 text-label-xs text-muted">
              Live location is temporarily out of date.
            </AppText>
          </AppView>
        ) : null}

        {tracking.deliveryOtp && !isFinished ? (
          <DeliveryOtpCard otp={tracking.deliveryOtp} />
        ) : null}

        {status !== 'cancelled' ? (
          driver ? (
            <DriverInfo
              driver={driver}
              onCall={isOnTheWay && driver.phone ? callDriver : undefined}
            />
          ) : tracking.vehicleName ? (
            <SharedVehicleCard vehicleName={tracking.vehicleName} />
          ) : status !== 'delivered' ? (
            <DriverInfo driver={null} searching={status === 'searching'} />
          ) : null
        ) : null}
        <TrackingTimeline stage={status} />
      </TrackingSheet>
    </AppView>
  );
}

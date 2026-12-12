import { Skeleton } from '@/components/feedback';
import { AnimatedView } from '@/components/layout';
import { AppPressable, AppText, AppView, Icon, SplitLineText, StatusTag } from '@/components/ui';
import { VehicleImage } from '@/components/media/vehicle-image';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import type { NearbyVehicleSummary, VehicleCatalog, VehicleType } from '@/types/api-models';
import { enterFromBelow } from '@/theme/motion';

interface VehicleRowProps {
  vehicle: VehicleType;
  nearby?: NearbyVehicleSummary;
  onPress: () => void;
}

function formatCapacity(kg: number): string | null {
  if (!kg) return null;
  return `${kg} kg`;
}

const BEST_FOR_KEY: Record<string, TranslationKey> = {
  TWO_WHEELER: 'home.vehicle.TWO_WHEELER',
  THREE_WHEELER: 'home.vehicle.THREE_WHEELER',
  MINI_TRUCK: 'home.vehicle.MINI_TRUCK',
  PICKUP_TRUCK: 'home.vehicle.PICKUP_TRUCK',
  LARGE_TRUCK: 'home.vehicle.LARGE_TRUCK',
};

function extraDescription(vehicle: VehicleType): string | null {
  const text = vehicle.description?.trim();
  if (!text || text === `${vehicle.capacityKg} kg payload`) return null;
  return text;
}

function formatCargoSize(size: NonNullable<VehicleType['cargoSizeCm']>): string {
  return `${size.length}×${size.width}×${size.height} cm`;
}

function formatAvailability(nearby: NearbyVehicleSummary | undefined): string | null {
  if (!nearby || nearby.count <= 0) return null;
  const countText = `${nearby.count} nearby`;
  if (nearby.nearestEtaMinutes != null) {
    return `${countText} · ${Math.max(1, nearby.nearestEtaMinutes)} min`;
  }
  return countText;
}

function vehicleLabel(
  vehicle: VehicleType,
  capacity: string | null,
  bestFor: string | null,
  availability: string | null,
) {
  return [
    vehicle.name,
    capacity && `carries up to ${capacity}`,
    vehicle.cargoSizeCm && `cargo bed ${formatCargoSize(vehicle.cargoSizeCm)}`,
    bestFor,
    availability,
  ]
    .filter(Boolean)
    .join(', ');
}

/** One vehicle as its own card: picture, name and load, live nearby availability, chevron. */
function VehicleRow({ vehicle, nearby, onPress }: VehicleRowProps) {
  const { t } = useTranslation();
  const capacity = formatCapacity(vehicle.capacityKg);
  const categoryKey = vehicle.category ? BEST_FOR_KEY[vehicle.category] : undefined;
  const bestFor = extraDescription(vehicle) ?? (categoryKey ? t(categoryKey) : null);
  const capacityLabel = vehicle.capacityKg ? t('home.upToKg', { kg: vehicle.capacityKg }) : null;
  const cargoLabel = vehicle.cargoSizeCm ? formatCargoSize(vehicle.cargoSizeCm) : null;
  const availability = formatAvailability(nearby);

  return (
    <AppPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={vehicleLabel(vehicle, capacity, bestFor, availability)}
      pressScale={0.98}
      className="flex-row items-center rounded-3xl border border-border/60 bg-surface py-3 pl-2 pr-3 shadow-card-subtle"
    >
      <AppView center className="h-[56px] w-[68px]">
        <VehicleImage
          imageUrl={vehicle.imageUrl}
          code={vehicle.code}
          style={{ width: 64, height: 48 }}
        />
      </AppView>
      <AppView className="ml-3 flex-1 flex-row items-center">
        <AppView className="flex-1 pr-2">
          <AppText numberOfLines={1} className="text-label-md font-bold text-foreground">
            {vehicle.name}
          </AppText>
          {/* Same spec line as the ride list: box icon, "Up to 20 kg · 40×40×40 cm", then the use. */}
          {capacityLabel || cargoLabel ? (
            <AppView row className="mt-0.5 items-center gap-1">
              <Icon name="shippingbox.fill" size={11} tone="brand" />
              <SplitLineText
                parts={[capacityLabel, cargoLabel]}
                className="text-label-xs font-medium text-muted"
                containerClassName="flex-1"
              />
            </AppView>
          ) : null}
          {bestFor ? (
            <AppText numberOfLines={1} className="mt-0.5 text-label-xs text-muted">
              {bestFor}
            </AppText>
          ) : null}
          {availability ? (
            <AppText numberOfLines={1} className="mt-0.5 text-label-xs font-semibold text-success">
              {availability}
            </AppText>
          ) : null}
        </AppView>
        <Icon name="chevron.right" size={16} tone="icon-subtle" />
      </AppView>
    </AppPressable>
  );
}

function VehicleListSkeleton() {
  return (
    <AppView className="mx-4 mt-2">
      {[0, 1, 2, 3].map((key) => (
        <Skeleton key={key} className="mb-3 h-[78px] w-full rounded-3xl" />
      ))}
    </AppView>
  );
}

export interface VehicleSelectionGridProps {
  catalog: VehicleCatalog | undefined;
  nearby?: readonly NearbyVehicleSummary[];
  onSelectVehicle: (vehicle: VehicleType) => void;
}

export function VehicleSelectionGrid({
  catalog,
  nearby = [],
  onSelectVehicle,
}: VehicleSelectionGridProps) {
  const { t } = useTranslation();
  const vehicles = catalog ? [...catalog.featured, ...catalog.standard] : [];
  const nearbyByType = new Map(nearby.map((item) => [item.vehicleTypeId, item]));
  const totalNearby = nearby.reduce((sum, item) => sum + item.count, 0);

  return (
    <AppView className="mt-7 w-full">
      <AppView className="mb-1 px-5">
        <AppView row className="flex-wrap items-center justify-between gap-2">
          <AppText accessibilityRole="header" className="text-heading-xs font-bold text-foreground">
            {t('home.chooseVehicle')}
          </AppText>
          {totalNearby > 0 ? (
            <StatusTag label={`${totalNearby} nearby`} tone="success" dot />
          ) : null}
        </AppView>
        <AppText className="mt-0.5 text-label-xs text-muted">{t('home.pickSize')}</AppText>
      </AppView>

      {catalog ? (
        <AppView className="mx-4 mt-2 gap-3">
          {vehicles.map((vehicle, index) => (
            <AnimatedView key={vehicle.id} entering={enterFromBelow(index)}>
              <VehicleRow
                vehicle={vehicle}
                nearby={nearbyByType.get(vehicle.id)}
                onPress={() => onSelectVehicle(vehicle)}
              />
            </AnimatedView>
          ))}
        </AppView>
      ) : (
        <VehicleListSkeleton />
      )}
    </AppView>
  );
}

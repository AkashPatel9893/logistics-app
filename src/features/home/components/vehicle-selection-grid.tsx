import { Skeleton } from '@/components/feedback';
import { AnimatedView } from '@/components/layout';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { VehicleImage } from '@/components/media/vehicle-image';
import type { VehicleCatalog, VehicleType } from '@/types/api-models';
import { enterFromBelow } from '@/theme/motion';

interface VehicleRowProps {
  vehicle: VehicleType;
  etaMinutes: number | null | undefined;
  onPress: () => void;
}

function formatCapacity(kg: number): string | null {
  if (!kg) return null;
  return `${kg} kg`;
}

const BEST_FOR: Record<string, string> = {
  TWO_WHEELER: 'Documents & parcels',
  THREE_WHEELER: 'Boxes & appliances',
  MINI_TRUCK: 'Shifting & commercial',
  PICKUP_TRUCK: 'Heavy industrial',
  LARGE_TRUCK: 'Full loads & long hauls',
};

function extraDescription(vehicle: VehicleType): string | null {
  const text = vehicle.description?.trim();
  if (!text || text === `${vehicle.capacityKg} kg payload`) return null;
  return text;
}

function formatCargoSize(size: NonNullable<VehicleType['cargoSizeCm']>): string {
  return `${size.length}×${size.width}×${size.height} cm`;
}

function vehicleLabel(vehicle: VehicleType, capacity: string | null, bestFor: string | null) {
  return [
    vehicle.name,
    capacity && `carries up to ${capacity}`,
    vehicle.cargoSizeCm && `cargo bed ${formatCargoSize(vehicle.cargoSizeCm)}`,
    bestFor,
  ]
    .filter(Boolean)
    .join(', ');
}

/** One vehicle as its own card: picture, name and load, ETA, chevron. */
function VehicleRow({ vehicle, etaMinutes, onPress }: VehicleRowProps) {
  const capacity = formatCapacity(vehicle.capacityKg);
  const bestFor =
    extraDescription(vehicle) ?? (vehicle.category ? BEST_FOR[vehicle.category] : null);
  const eta = etaMinutes != null ? `${Math.max(1, etaMinutes)} min away` : null;

  return (
    <AppPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[vehicleLabel(vehicle, capacity, bestFor), eta]
        .filter(Boolean)
        .join(', ')}
      pressScale={0.98}
      className="flex-row items-center rounded-3xl border border-border/60 bg-surface py-2 pl-2 pr-3 shadow-card-subtle"
    >
      <AppView center className="h-[68px] w-[84px]">
        <VehicleImage
          imageUrl={vehicle.imageUrl}
          code={vehicle.code}
          style={{ width: 80, height: 58 }}
        />
      </AppView>
      <AppView className="ml-3 flex-1 flex-row items-center">
        <AppView className="flex-1 pr-2">
          <AppText numberOfLines={1} className="text-[16px] font-bold text-foreground">
            {vehicle.name}
          </AppText>
          <AppText numberOfLines={1} className="mt-0.5 text-[14px] text-muted">
            {[capacity && `Up to ${capacity}`, bestFor].filter(Boolean).join(' · ')}
          </AppText>
          {eta ? (
            <AppText className="mt-0.5 text-[12px] font-semibold text-success">{eta}</AppText>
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
        <Skeleton key={key} className="mb-2.5 h-[86px] w-full rounded-3xl" />
      ))}
    </AppView>
  );
}

export interface VehicleSelectionGridProps {
  catalog: VehicleCatalog | undefined;
  etas: Map<string, number> | undefined;
  onSelectVehicle: (vehicle: VehicleType) => void;
}

export function VehicleSelectionGrid({
  catalog,
  etas,
  onSelectVehicle,
}: VehicleSelectionGridProps) {
  const vehicles = catalog ? [...catalog.featured, ...catalog.standard] : [];

  return (
    <AppView className="mt-7 w-full">
      <AppView className="mb-1 px-5">
        <AppText accessibilityRole="header" className="text-[20px] font-bold text-foreground">
          Choose a vehicle
        </AppText>
        <AppText className="mt-0.5 text-[12px] text-muted">
          Pick the size that fits your load
        </AppText>
      </AppView>

      {catalog ? (
        <AppView className="mx-4 mt-2 gap-2.5">
          {vehicles.map((vehicle, index) => (
            <AnimatedView key={vehicle.id} entering={enterFromBelow(index)}>
              <VehicleRow
                vehicle={vehicle}
                etaMinutes={etas ? (etas.get(String(vehicle.id)) ?? null) : undefined}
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

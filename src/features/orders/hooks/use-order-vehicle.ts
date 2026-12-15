import type { Order } from '@/types/api-models';
import { useVehicleCatalog } from '@/queries/use-vehicle-catalog';

/** "Pickup 8ft" → "PICKUP_8FT", so a name can stand in for a code. */
function nameToCode(name: string): string {
  return name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * The order's vehicle, filled in from the catalog. The past-orders list only sends the vehicle
 * name (no id, code or picture), so the catalog is matched by id first, then by name, and the
 * name itself is the last resort for picking the bundled picture.
 */
export function useOrderVehicle(order: Order) {
  const catalog = useVehicleCatalog().data;
  const all = catalog ? [...catalog.featured, ...catalog.standard] : [];
  const name = order.vehicle.name.trim();
  const fromCatalog =
    (order.vehicle.id ? all.find((v) => v.id === order.vehicle.id) : undefined) ??
    (name ? all.find((v) => v.name.trim().toLowerCase() === name.toLowerCase()) : undefined);
  return {
    name: name || fromCatalog?.name || 'Delivery',
    imageUrl: order.vehicle.imageUrl ?? fromCatalog?.imageUrl ?? null,
    code: order.vehicle.code ?? fromCatalog?.code ?? (name ? nameToCode(name) : null),
    capacityKg: fromCatalog?.capacityKg ?? null,
  };
}

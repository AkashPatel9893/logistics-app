import type { ImageSourcePropType } from 'react-native';

const SCOOTER: ImageSourcePropType = require('@/assets/images/vehicles/scooter.webp');
const THREE_WHEELER: ImageSourcePropType = require('@/assets/images/vehicles/three-wheeler.webp');
const MINI_TRUCK: ImageSourcePropType = require('@/assets/images/vehicles/mini-truck.webp');
const PICKUP: ImageSourcePropType = require('@/assets/images/vehicles/pickup.webp');
const HEAVY_TRUCK: ImageSourcePropType = require('@/assets/images/vehicles/heavy-truck.webp');

const BY_CODE: Record<string, ImageSourcePropType> = {
  BIKE: SCOOTER,
  TWO_WHEELER: SCOOTER,
  SCOOTER,
  MINI_3W: THREE_WHEELER,
  THREE_WHEELER,
  TATA_ACE: MINI_TRUCK,
  PICKUP_8FT: PICKUP,
  PICKUP_9FT: PICKUP,
  TATA_407: HEAVY_TRUCK,
  TRUCK_14FT: HEAVY_TRUCK,
  '14FT': HEAVY_TRUCK,
  TRUCK_17FT: HEAVY_TRUCK,
  '17FT': HEAVY_TRUCK,
  TRUCK_19FT: HEAVY_TRUCK,
  '19FT': HEAVY_TRUCK,
};

export function getBundledVehicleImage(code: string | null | undefined): ImageSourcePropType {
  const key = (code ?? '').toUpperCase();
  const exact = BY_CODE[key];
  if (exact) return exact;
  if (/BIKE|SCOOT|TWO_?WHEEL|2_?W/.test(key)) return SCOOTER;
  if (/THREE|3_?W|AUTO|RICKSHAW/.test(key)) return THREE_WHEELER;
  if (/PICK|8_?FT|9_?FT/.test(key)) return PICKUP;
  if (/407|14_?FT|17_?FT|19_?FT|LARGE|HEAVY|CONTAINER|TRAILER|TON|LORRY|CARGO/.test(key)) {
    return HEAVY_TRUCK;
  }
  return MINI_TRUCK;
}

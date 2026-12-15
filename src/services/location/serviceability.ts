import { catalogApi } from '@/services/api/catalog';
import { isInServiceArea, type GeoPoint } from '@/utils/geo';
import { Alert } from '@/services/native/native';

export const NOT_SERVICEABLE_TITLE = 'Area not serviceable';

export function notServiceableMessage(kind: 'pickup' | 'drop' | 'stop'): string {
  const role = kind === 'pickup' ? 'pickup' : kind === 'stop' ? 'stop' : 'drop';
  return `Sorry, Ryno doesn't deliver to this ${role} location yet. Try choosing another spot.`;
}

export async function isServiceable(point: GeoPoint): Promise<boolean> {
  if (!isInServiceArea(point)) return false;
  try {
    return await catalogApi.isServiceable(point);
  } catch {
    Alert.alert(
      'Could not verify area',
      'We could not check service availability right now. Please check your connection and try again.',
    );
    return false;
  }
}

export function alertNotServiceable(kind: 'pickup' | 'drop' | 'stop'): void {
  Alert.alert(NOT_SERVICEABLE_TITLE, notServiceableMessage(kind));
}

import * as LegacyLocation from 'expo-location';
import { Location, LocationProfile } from 'expo-location/next';

export { LegacyLocation, Location, LocationProfile };
export type LocationGeocodedAddress = LegacyLocation.LocationGeocodedAddress;

/**
 * Android's Geocoder can stall and never answer (seen on the emulator). Bound every native
 * geocoder call so map picking, address saving, and order submission never hang indefinitely.
 */
export const GEOCODER_TIMEOUT_MS = 5_000;

export function withGeocoderTimeout<T>(lookup: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Geocoder timed out')), GEOCODER_TIMEOUT_MS);
    lookup.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export function reverseGeocodeWithTimeout(point: {
  latitude: number;
  longitude: number;
}): Promise<LocationGeocodedAddress[]> {
  return withGeocoderTimeout(LegacyLocation.reverseGeocodeAsync(point));
}

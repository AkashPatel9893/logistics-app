import { requireOptionalNativeModule } from 'expo';

export interface PickedImage {
  uri: string;
  mimeType: string;
  fileName: string;
}

/**
 * Thrown when this build of the app was made before the photo picker was added: the JS is there
 * but the native module isn't, until the app is rebuilt.
 */
export class ImagePickerUnavailableError extends Error {
  constructor() {
    super('Adding photos needs the latest version of the app.');
    this.name = 'ImagePickerUnavailableError';
  }
}

/** True when this build has the native photo picker. */
export function isImagePickerAvailable(): boolean {
  return requireOptionalNativeModule('ExponentImagePicker') != null;
}

/**
 * Opens the system photo picker (Android's Photo Picker, iOS's PHPicker: neither asks for a
 * permission) and returns up to `limit` JPEG/PNG photos, or [] when the person cancels. The module
 * is loaded on first use so an older build without it doesn't crash on start.
 */
export async function pickImages(limit: number): Promise<PickedImage[]> {
  if (limit <= 0) return [];
  if (!isImagePickerAvailable()) throw new ImagePickerUnavailableError();
  const ImagePicker = await import('expo-image-picker');
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: limit > 1,
    selectionLimit: limit,
    // Re-encodes to JPEG, so HEIC/WebP photos come out in a type the server accepts.
    quality: 0.7,
    exif: false,
  });
  if (result.canceled) return [];
  return result.assets.slice(0, limit).map((asset, i) => {
    const isPng = asset.mimeType === 'image/png';
    const ext = isPng ? 'png' : 'jpg';
    return {
      uri: asset.uri,
      mimeType: isPng ? 'image/png' : 'image/jpeg',
      fileName: `claim-photo-${Date.now()}-${i}.${ext}`,
    };
  });
}

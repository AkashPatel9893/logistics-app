import { requireOptionalNativeModule } from 'expo';
import { File, FileMode } from 'expo-file-system';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export interface PickedImage {
  uri: string;
  mimeType: string;
  fileName: string;
  assetId?: string | null;
  sizeBytes?: number;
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

/** Thrown when a picked file violates server size or MIME rules (JPEG/PNG/PDF <= 10 MB). */
export class ImagePickerValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImagePickerValidationError';
  }
}

/** True when this build has the native photo picker. */
export function isImagePickerAvailable(): boolean {
  return requireOptionalNativeModule('ExponentImagePicker') != null;
}

const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png']);
const DOCUMENT_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'application/pdf']);

function sniffMimeFromBytes(bytes: Uint8Array): string | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return 'application/pdf';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  if (
    bytes.length >= 12 &&
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    return 'image/heic';
  }
  return null;
}

function mimeFromExtension(nameOrUri: string | null | undefined): string | null {
  const lower = (nameOrUri ?? '').split('?')[0].toLowerCase();
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.heic') || lower.endsWith('.heif')) return 'image/heic';
  return null;
}

function extensionForMime(mime: string): string {
  if (mime === 'image/png') return 'png';
  if (mime === 'application/pdf') return 'pdf';
  return 'jpg';
}

async function inspectPickedFile(
  uri: string,
  hintMime: string | null | undefined,
  hintName: string | null | undefined,
  hintSize: number | undefined,
  allowed: Set<string>,
  allowedLabel: string,
): Promise<{ mimeType: string; sizeBytes: number | undefined }> {
  let sizeBytes = hintSize;
  let sniffed: string | null = null;
  try {
    const file = new File(uri);
    if (sizeBytes == null && file.size > 0) sizeBytes = file.size;
    if (sizeBytes !== undefined && sizeBytes > MAX_UPLOAD_BYTES) {
      throw new ImagePickerValidationError('Files must be 10 MB or smaller.');
    }
    const handle = file.open(FileMode.ReadOnly);
    try {
      const header = await handle.readBytes(16);
      sniffed = sniffMimeFromBytes(header);
    } finally {
      handle.close();
    }
  } catch (error) {
    if (error instanceof ImagePickerValidationError) throw error;
    // Content URIs or platform quirks that block direct byte reads fall back to declared metadata.
  }

  if (sizeBytes !== undefined) {
    if (sizeBytes === 0) throw new ImagePickerValidationError('The selected file is empty.');
    if (sizeBytes > MAX_UPLOAD_BYTES) {
      throw new ImagePickerValidationError('Files must be 10 MB or smaller.');
    }
  }

  const declared = hintMime?.toLowerCase() ?? null;
  const resolved = sniffed ?? declared ?? mimeFromExtension(hintName) ?? mimeFromExtension(uri);
  if (!resolved || !allowed.has(resolved)) {
    throw new ImagePickerValidationError(`Only ${allowedLabel} files are supported.`);
  }
  return { mimeType: resolved, sizeBytes };
}

/**
 * Opens the system photo picker (Android's Photo Picker, iOS's PHPicker: neither asks for a
 * permission) and returns up to `limit` validated JPEG/PNG photos (<= 10 MB), or [] when cancelled.
 * The module is loaded on first use so an older build without it doesn't crash on start.
 */
export async function pickImages(limit: number): Promise<PickedImage[]> {
  if (limit <= 0) return [];
  if (!isImagePickerAvailable()) throw new ImagePickerUnavailableError();
  const ImagePicker = await import('expo-image-picker');
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: limit > 1,
    selectionLimit: limit,
    // Compatible representation converts iOS HEIC/HEIF photos into JPEG; quality re-encodes large photos.
    preferredAssetRepresentationMode:
      ImagePicker.UIImagePickerPreferredAssetRepresentationMode?.Compatible,
    quality: 0.7,
    exif: false,
  });
  if (result.canceled) return [];

  const picked: PickedImage[] = [];
  const seenKeys = new Set<string>();
  for (const [i, asset] of result.assets.slice(0, limit).entries()) {
    const dedupeKey = asset.assetId ? `asset:${asset.assetId}` : `uri:${asset.uri}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const { mimeType, sizeBytes } = await inspectPickedFile(
      asset.uri,
      asset.mimeType,
      asset.fileName,
      asset.fileSize,
      IMAGE_MIME_TYPES,
      'JPEG and PNG',
    );
    const ext = extensionForMime(mimeType);
    picked.push({
      uri: asset.uri,
      mimeType,
      fileName: `photo-${Date.now()}-${i}.${ext}`,
      assetId: asset.assetId ?? null,
      sizeBytes,
    });
  }
  return picked;
}

/**
 * Opens the system document picker for one JPEG, PNG, or PDF (<= 10 MB), or null when cancelled.
 */
export async function pickDocumentFile(): Promise<PickedImage | null> {
  const result = await File.pickFileAsync({
    mimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
  });
  if (result.canceled) return null;
  const file = result.result;
  const { mimeType, sizeBytes } = await inspectPickedFile(
    file.uri,
    file.type || null,
    file.name || null,
    file.size > 0 ? file.size : undefined,
    DOCUMENT_MIME_TYPES,
    'JPEG, PNG, and PDF',
  );
  const ext = extensionForMime(mimeType);
  const cleanName = file.name?.trim() || `document-${Date.now()}.${ext}`;
  return {
    uri: file.uri,
    mimeType,
    fileName: cleanName.includes('.') ? cleanName : `${cleanName}.${ext}`,
    sizeBytes,
  };
}

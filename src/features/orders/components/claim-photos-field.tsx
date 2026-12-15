import { AppImage } from '@/components/media';
import { AppPressable, AppText, AppView, CloseButton, Icon } from '@/components/ui';
import {
  ImagePickerUnavailableError,
  ImagePickerValidationError,
  pickImages,
  type PickedImage,
} from '@/services/native/image-picker';
import { Alert } from '@/services/native/native';

/** The backend takes at most 5 photos per claim. */
export const MAX_CLAIM_PHOTOS = 5;

export interface ClaimPhotosFieldProps {
  photos: PickedImage[];
  onChange: (photos: PickedImage[]) => void;
  disabled?: boolean;
}

function dedupePhotos(existing: PickedImage[], incoming: PickedImage[]): PickedImage[] {
  const seenUris = new Set(existing.map((p) => p.uri));
  const seenAssets = new Set(existing.map((p) => p.assetId).filter(Boolean));
  const merged = [...existing];
  for (const photo of incoming) {
    if (seenUris.has(photo.uri)) continue;
    if (photo.assetId && seenAssets.has(photo.assetId)) continue;
    seenUris.add(photo.uri);
    if (photo.assetId) seenAssets.add(photo.assetId);
    merged.push(photo);
    if (merged.length >= MAX_CLAIM_PHOTOS) break;
  }
  return merged;
}

/**
 * "Photos (optional)": thumbnails of the picked photos, each with a remove button, and an
 * "Add photo" tile until there are five. Opens the system photo picker, which needs no permission.
 */
export function ClaimPhotosField({ photos, onChange, disabled = false }: ClaimPhotosFieldProps) {
  const left = MAX_CLAIM_PHOTOS - photos.length;

  const add = async () => {
    try {
      const picked = await pickImages(left);
      if (picked.length) onChange(dedupePhotos(photos, picked));
    } catch (error) {
      Alert.alert(
        'Could not add photos',
        error instanceof ImagePickerUnavailableError
          ? 'Update the app to add photos. You can still file the claim without them.'
          : error instanceof ImagePickerValidationError
            ? error.message
            : 'Please try again.',
      );
    }
  };

  return (
    <AppView className="mt-4">
      <AppText className="text-label-sm font-semibold text-foreground">
        Photos{' '}
        <AppText className="text-label-sm font-normal text-muted">
          (optional, up to 5 · JPEG/PNG · max 10 MB)
        </AppText>
      </AppText>
      <AppView row className="mt-2 flex-wrap gap-2">
        {photos.map((photo, i) => (
          <AppView key={photo.uri} className="size-20 overflow-hidden rounded-xl bg-surface-muted">
            <AppImage
              source={{ uri: photo.uri }}
              contentFit="cover"
              style={{ width: '100%', height: '100%' }}
              accessibilityLabel={`Photo ${i + 1}`}
            />
            <CloseButton
              variant="clear"
              onPress={() => {
                if (!disabled) onChange(photos.filter((p) => p.uri !== photo.uri));
              }}
              label={`Remove photo ${i + 1}`}
              className="absolute right-1 top-1 bg-inverse/75"
            />
          </AppView>
        ))}
        {left > 0 ? (
          <AppPressable
            onPress={() => void add()}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel="Add photo"
            className="min-h-20 min-w-20 items-center justify-center gap-1 rounded-xl border border-dashed border-border-strong px-1.5 active:bg-surface-muted"
          >
            <Icon name="plus" size={20} tone="foreground" />
            <AppText className="text-center text-label-xs font-medium text-foreground">
              Add photo
            </AppText>
          </AppPressable>
        ) : null}
      </AppView>
    </AppView>
  );
}

import { AppImage } from '@/components/media';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { Alert } from '@/services/native/native';
import {
  ImagePickerUnavailableError,
  pickImages,
  type PickedImage,
} from '@/services/native/image-picker';

/** The backend takes at most 5 photos per claim. */
export const MAX_CLAIM_PHOTOS = 5;

export interface ClaimPhotosFieldProps {
  photos: PickedImage[];
  onChange: (photos: PickedImage[]) => void;
  disabled?: boolean;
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
      if (picked.length) onChange([...photos, ...picked].slice(0, MAX_CLAIM_PHOTOS));
    } catch (error) {
      Alert.alert(
        'Could not add photos',
        error instanceof ImagePickerUnavailableError
          ? 'Update the app to add photos. You can still file the claim without them.'
          : 'Please try again.',
      );
    }
  };

  return (
    <AppView className="mt-4">
      <AppText className="text-label-sm font-semibold text-foreground">
        Photos{' '}
        <AppText className="text-label-sm font-normal text-muted">(optional, up to 5)</AppText>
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
            <AppPressable
              onPress={() => onChange(photos.filter((p) => p.uri !== photo.uri))}
              disabled={disabled}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Remove photo ${i + 1}`}
              className="absolute right-1 top-1 rounded-full bg-black/60"
            >
              <Icon name="xmark.circle.fill" size={20} tone="brand-foreground" />
            </AppPressable>
          </AppView>
        ))}
        {left > 0 ? (
          <AppPressable
            onPress={add}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel="Add photo"
            className="size-20 items-center justify-center gap-1 rounded-xl border border-dashed border-border-strong active:bg-surface-muted"
          >
            <Icon name="plus" size={20} tone="foreground" />
            <AppText className="text-label-xs font-medium text-foreground">Add photo</AppText>
          </AppPressable>
        ) : null}
      </AppView>
    </AppView>
  );
}

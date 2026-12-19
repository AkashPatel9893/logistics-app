import { Image, type ImageProps } from 'expo-image';
import type { ImageSourcePropType } from 'react-native';
import { withUniwind } from 'uniwind';

const StyledImage = withUniwind(Image);

export interface AppImageProps extends Omit<ImageProps, 'source'> {
  source?: ImageProps['source'] | ImageSourcePropType;
  className?: string;
}

function getSourceUri(source: AppImageProps['source']): string | null {
  if (typeof source === 'string') return source;
  if (source && typeof source === 'object' && !Array.isArray(source) && 'uri' in source) {
    return typeof source.uri === 'string' ? source.uri : null;
  }
  return null;
}

export function AppImage({
  transition = 200,
  cachePolicy = 'memory-disk',
  source,
  ...props
}: AppImageProps) {
  const uri = getSourceUri(source);
  // Signed backend `/files/{token}` links carry Cache-Control: private, no-store and expire quickly.
  const effectiveCachePolicy = uri && uri.includes('/files/') ? 'none' : cachePolicy;
  return (
    <StyledImage
      transition={transition}
      cachePolicy={effectiveCachePolicy}
      source={source as ImageProps['source']}
      {...props}
    />
  );
}

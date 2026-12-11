import { useEffect, useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import { AnimatedView, AppScrollView } from '@/components/layout';
import { AppImage } from '@/components/media';
import { AppPressable, AppText } from '@/components/ui';
import type { OfferBanner } from '@/types/api-models';
import { ENTER_EASE_OUT, FadeInRight } from '@/theme/motion';
import { useWindowDimensions } from '@/services/native/native';
import { registerSessionCleanup } from '@/utils/session-cleanup';

const SIDE_PADDING = 16;
const CARD_GAP = 12;
const CARD_WIDTH_RATIO = 0.86;
const OFFER_BANNER_ASPECT_RATIO = 1200 / 440;

const seen = new Set<string>();

registerSessionCleanup(() => {
  seen.clear();
});

function markSeen(
  banner: OfferBanner | undefined,
  onTrackBanner?: (bannerId: string, event: 'IMPRESSION' | 'CLICK') => void,
) {
  if (!banner || seen.has(banner.id)) return;
  seen.add(banner.id);
  onTrackBanner?.(banner.id, 'IMPRESSION');
}

export interface OfferBannerCarouselProps {
  banners: OfferBanner[];
  onSelectBanner?: (banner: OfferBanner) => void;
  onTrackBanner?: (bannerId: string, event: 'IMPRESSION' | 'CLICK') => void;
}

export function OfferBannerCarousel({
  banners,
  onSelectBanner,
  onTrackBanner,
}: OfferBannerCarouselProps) {
  const { width } = useWindowDimensions();
  const [failedIds, setFailedIds] = useState<ReadonlySet<string>>(new Set());
  const visible = banners.filter((banner) => !failedIds.has(banner.id));
  const firstId = visible[0]?.id;
  const fullWidth = width - SIDE_PADDING * 2;
  const cardWidth = visible.length === 1 ? fullWidth : Math.round(fullWidth * CARD_WIDTH_RATIO);
  const cardHeight = Math.round(cardWidth / OFFER_BANNER_ASPECT_RATIO);

  useEffect(() => {
    markSeen(
      visible.find((b) => b.id === firstId),
      onTrackBanner,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the first banner changes
  }, [firstId]);

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / (cardWidth + CARD_GAP));
    markSeen(visible[index], onTrackBanner);
  };

  if (visible.length === 0) return null;

  return (
    <AnimatedView
      entering={FadeInRight.duration(260).easing(ENTER_EASE_OUT)}
      className="mt-8 w-full"
    >
      <AppText
        accessibilityRole="header"
        className="mb-3 px-5 text-heading-xs font-bold text-foreground"
      >
        Offers for you
      </AppText>
      <AppScrollView
        horizontal
        snapToInterval={cardWidth + CARD_GAP}
        decelerationRate="fast"
        onMomentumScrollEnd={handleScrollEnd}
        contentContainerStyle={{ paddingHorizontal: SIDE_PADDING, gap: CARD_GAP }}
      >
        {visible.map((banner) => {
          return (
            <AppPressable
              key={banner.id}
              onPress={() => {
                onTrackBanner?.(banner.id, 'CLICK');
                onSelectBanner?.(banner);
              }}
              disabled={!onSelectBanner}
              dimOnDisabled={false}
              pressScale={0.98}
              accessibilityRole="button"
              accessibilityLabel={
                banner.altText ||
                (banner.couponCode ? `Apply offer ${banner.couponCode}` : 'View offer')
              }
              className="overflow-hidden rounded-3xl"
            >
              <AppImage
                source={{ uri: banner.imageUrl }}
                contentFit="cover"
                onError={() => setFailedIds((prev) => new Set(prev).add(banner.id))}
                style={{ width: cardWidth, height: cardHeight }}
              />
            </AppPressable>
          );
        })}
      </AppScrollView>
    </AnimatedView>
  );
}

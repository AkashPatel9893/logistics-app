import { AppImage } from '@/components/media';
import { AppView } from '@/components/ui';
import { useWindowDimensions } from '@/services/native/native';

const HERO_TRUCK_IMAGE = require('@/assets/images/HeroTruck.webp');
const HERO_BACKGROUND_IMAGE = require('@/assets/images/HeroBg.webp');

const TRUCK_OVERHANG = 70;

export function HeroBanner() {
  const { height } = useWindowDimensions();
  const bannerHeight = Math.min(Math.max(height * 0.44, 320), 420);

  return (
    <AppView
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      renderToHardwareTextureAndroid
      className="mx-4 mt-2"
      style={{ height: bannerHeight + TRUCK_OVERHANG }}
    >
      <AppView
        className="rounded-[32px] bg-brand shadow-xl shadow-brand/20"
        style={{ height: bannerHeight }}
      >
        <AppImage
          source={HERO_BACKGROUND_IMAGE}
          contentFit="cover"
          className="absolute inset-0 rounded-[32px]"
        />
      </AppView>
      <AppImage
        source={HERO_TRUCK_IMAGE}
        contentFit="contain"
        className="absolute bottom-0 right-0 w-[92%]"
        style={{ height: bannerHeight * 0.74 }}
      />
    </AppView>
  );
}

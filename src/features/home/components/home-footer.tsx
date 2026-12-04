import { AppImage } from '@/components/media';
import { AppText, AppView, Icon } from '@/components/ui';
import { useThemeColor } from '@/theme/use-theme-color';

const HOME_FOOTER_SKYLINE = require('@/assets/images/home-footer-skyline.webp');
const SKYLINE_ASPECT_RATIO = 1200 / 487;

export function HomeFooter() {
  const skylineTint = useThemeColor('subtle');

  return (
    <AppView className="mt-10">
      {/* A quiet sign-off: big, tight, muted type that reads as part of the page, not a heading. */}
      <AppView className="mb-3 px-5">
        <AppText className="text-[40px] font-bold leading-[42px] tracking-[-1.6px] text-subtle">
          Proudly made
        </AppText>
        <AppView row className="items-center">
          <AppText className="text-[40px] font-bold leading-[42px] tracking-[-1.6px] text-subtle">
            in India
          </AppText>
          <AppView className="ml-2 -rotate-12">
            <Icon name="heart.fill" size={30} tone="brand" />
          </AppView>
        </AppView>
      </AppView>
      <AppImage
        source={HOME_FOOTER_SKYLINE}
        tintColor={skylineTint}
        contentFit="contain"
        transition={0}
        accessible={false}
        className="w-full opacity-55"
        style={{ aspectRatio: SKYLINE_ASPECT_RATIO }}
      />
    </AppView>
  );
}

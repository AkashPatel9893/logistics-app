import { AppImage } from '@/components/media';
import { AppText, AppView, Icon } from '@/components/ui';
import { useThemeColor } from '@/theme/use-theme-color';

const HOME_FOOTER_SKYLINE = require('@/assets/images/home-footer-skyline.webp');
const SKYLINE_ASPECT_RATIO = 1200 / 487;
const FOOTER_TEXT_STYLE = { includeFontPadding: false } as const;

export function HomeFooter() {
  const skylineTint = useThemeColor('subtle');

  return (
    <AppView className="mt-10">
      {/* A sign-off in two tones: a faint first line, a stronger second line with the heart, in
          the app's heading type (Plus Jakarta Sans Bold, normal spacing), not a display face. */}
      <AppView className="mb-3 px-5">
        {/* Each line gets its full glyph height so Android never clips the caps or the "y"
            descender; the negative margin keeps the two lines visually tight. */}
        <AppText
          className="text-[32px] font-bold leading-[42px] text-icon-faint"
          style={FOOTER_TEXT_STYLE}
        >
          Proudly made
        </AppText>
        <AppView row className="-mt-1.5 items-center">
          <AppText
            className="text-[32px] font-bold leading-[42px] text-muted"
            style={FOOTER_TEXT_STYLE}
          >
            in India
          </AppText>
          <AppView className="ml-2 -rotate-12">
            <Icon name="heart.fill" size={26} tone="brand" />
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

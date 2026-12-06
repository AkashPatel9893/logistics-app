import { AppImage } from '@/components/media';
import { AppText, AppView, Icon } from '@/components/ui';
import { useThemeColor } from '@/theme/use-theme-color';

const HOME_FOOTER_SKYLINE = require('@/assets/images/home-footer-skyline.webp');
const SKYLINE_ASPECT_RATIO = 1200 / 487;
const FOOTER_TEXT_STYLE = { includeFontPadding: false, paddingRight: 2 } as const;

export function HomeFooter() {
  const skylineTint = useThemeColor('subtle');

  return (
    <AppView className="mt-10">
      {/* A sign-off in two tones: a faint first line, a stronger second line with the heart, in
          heavy, tight type so it has character without shouting. */}
      <AppView className="mb-3 px-5">
        {/* Each line gets its full glyph height (a 42 px line clipped the caps and the "y"
            descender on Android); the negative margin keeps the two lines visually tight. */}
        <AppText
          className="text-[44px] font-extrabold leading-[56px] tracking-[-1.8px] text-icon-faint"
          style={FOOTER_TEXT_STYLE}
        >
          Proudly made
        </AppText>
        <AppView row className="-mt-3 items-center">
          <AppText
            className="text-[44px] font-extrabold leading-[56px] tracking-[-1.8px] text-muted"
            style={FOOTER_TEXT_STYLE}
          >
            in India
          </AppText>
          <AppView className="ml-2.5 -rotate-12">
            <Icon name="heart.fill" size={34} tone="brand" />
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

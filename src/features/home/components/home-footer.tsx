import { AppImage } from '@/components/media';
import { AppText, AppView, Icon } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { useThemeColor } from '@/theme/use-theme-color';

const HOME_FOOTER_SKYLINE = require('@/assets/images/home-footer-skyline.webp');
const SKYLINE_ASPECT_RATIO = 1200 / 487;

export function HomeFooter() {
  const skylineTint = useThemeColor('subtle');
  const { t } = useTranslation();

  return (
    <AppView className="mt-10">
      {/* A sign-off in two tones: a faint first line, a stronger second line with the heart, in
          the app's heading type (Plus Jakarta Sans Bold, normal spacing), not a display face. */}
      <AppView className="mb-3 px-5">
        <AppText allowFontScaling={false} className="text-heading-lg font-bold text-icon-faint">
          {t('home.footerLine1')}
        </AppText>
        <AppView row className="-mt-1.5 items-center">
          <AppText allowFontScaling={false} className="text-heading-lg font-bold text-muted">
            {t('home.footerLine2')}
          </AppText>
          <AppView className="ml-2 mt-0.5 -rotate-12">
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

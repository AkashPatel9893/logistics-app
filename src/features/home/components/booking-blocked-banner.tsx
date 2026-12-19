import { AnimatedView } from '@/components/layout';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { DURATION, FadeIn, FadeOut } from '@/theme/motion';

export interface BookingBlockedBannerProps {
  onContactSupport: () => void;
}

export function BookingBlockedBanner({ onContactSupport }: BookingBlockedBannerProps) {
  const { t } = useTranslation();

  return (
    <AnimatedView
      entering={FadeIn.duration(DURATION.enter)}
      exiting={FadeOut.duration(DURATION.small)}
      className="mx-4 mt-3"
    >
      <AppView
        accessibilityRole="alert"
        className="rounded-2xl border border-danger/30 bg-danger-soft px-4 py-3.5"
      >
        <AppView row className="items-start gap-3">
          <AppView center className="mt-0.5 size-9 shrink-0 rounded-full bg-danger/15">
            <Icon name="exclamationmark.bubble.fill" size={18} tone="danger" />
          </AppView>
          <AppView className="flex-1">
            <AppText className="text-label-sm font-bold text-foreground">
              {t('bookingBlocked.title')}
            </AppText>
            <AppText className="mt-0.5 text-label-xs text-foreground-secondary">
              {t('bookingBlocked.bannerBody')}
            </AppText>
            <AppPressable
              onPress={onContactSupport}
              pressScale={0.98}
              accessibilityRole="button"
              accessibilityLabel={t('bookingBlocked.contactSupport')}
              className="mt-2.5 self-start rounded-full bg-danger px-3.5 py-1.5"
            >
              <AppText className="text-label-xs font-semibold text-brand-foreground">
                {t('bookingBlocked.contactSupport')}
              </AppText>
            </AppPressable>
          </AppView>
        </AppView>
      </AppView>
    </AnimatedView>
  );
}

import { AppPressable, AppText, AppView, Icon, IconBadge, StatusTag } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';

export interface LiveChatHeroCardProps {
  onPress: () => void;
}

/**
 * Prominent 24×7 Live Support entry card on Help: routes directly to `/support-chat`.
 */
export function LiveChatHeroCard({ onPress }: LiveChatHeroCardProps) {
  const { t } = useTranslation();
  return (
    <AppPressable
      onPress={onPress}
      pressScale={0.98}
      accessibilityRole="button"
      accessibilityLabel={`${t('support.liveChatTitle')}. ${t('support.liveChatSubtitle')}`}
      className="mt-4 rounded-3xl border border-brand-border/70 bg-surface p-4 shadow-card"
    >
      <AppView row className="items-center gap-3.5">
        <IconBadge
          name="message.fill"
          size="lg"
          shape="rounded"
          iconSize={20}
          tone="brand-foreground"
          className="bg-brand"
        />
        <AppView className="flex-1">
          <AppView row className="flex-wrap items-center gap-2">
            <AppText className="text-label-lg font-bold text-foreground">
              {t('support.liveChatTitle')}
            </AppText>
            <StatusTag label={t('support.liveChatBadge')} tone="brand" dot />
          </AppView>
          <AppText className="mt-1 text-paragraph-sm text-muted">
            {t('support.liveChatSubtitle')}
          </AppText>
        </AppView>
        <Icon name="chevron.right" size={16} tone="brand-strong" />
      </AppView>
    </AppPressable>
  );
}

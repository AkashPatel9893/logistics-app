import { AnimatedView } from '@/components/layout';
import {
  AppPressable,
  AppText,
  AppView,
  Button,
  Icon,
  RadioIndicator,
  StatusTag,
} from '@/components/ui';
import { enterFromBelow } from '@/theme/motion';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/utils/cn';

import { CheckoutSectionHeader } from './upi-app-strip';

const LIST_CARD =
  'overflow-hidden rounded-3xl border border-border/60 bg-surface shadow-card-subtle';

export function CheckoutStateCard({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string;
  body: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <AppView className="mt-10 items-center rounded-2xl bg-surface-muted p-6">
      <AppText className="text-center text-label-md font-semibold text-foreground">{title}</AppText>
      <AppText className="mb-4 mt-1 text-center text-label-sm text-muted">{body}</AppText>
      <Button label={actionLabel} size="md" onPress={onAction} />
    </AppView>
  );
}

/**
 * Credit/debit card checkout row: live hosted Easebuzz redirect when `enabled === true`,
 * or disabled `Soon` placeholder only when backend disables cards (`enabled === false`).
 */
export function CardOptionSection({
  enabled,
  selected,
  onSelect,
}: {
  enabled: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const { t } = useTranslation();
  return (
    <AnimatedView entering={enterFromBelow(2)}>
      <CheckoutSectionHeader title={t('payment.cards')} />
      <AppView className={LIST_CARD}>
        {enabled ? (
          <AppView className={cn(selected && 'bg-brand-soft/45')}>
            <AppPressable
              onPress={onSelect}
              pressScale={0.99}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`${t('wallet.creditDebitCard')}. ${t('payment.cardsSubtitle')}`}
              className="flex-row items-center gap-3.5 px-4 py-3.5 active:bg-surface-muted/60"
            >
              <AppView
                center
                className={cn(
                  'h-9 w-[54px] shrink-0 rounded-xl border bg-surface',
                  selected ? 'border-brand' : 'border-border/80',
                )}
              >
                <Icon name="credit-card" size={20} tone={selected ? 'brand' : 'foreground'} />
              </AppView>
              <AppView className="min-w-0 flex-1">
                <AppText numberOfLines={1} className="text-label-md font-semibold text-foreground">
                  {t('wallet.creditDebitCard')}
                </AppText>
                <AppText numberOfLines={1} className="mt-0.5 text-label-xs text-muted">
                  {t('payment.cardsSubtitle')}
                </AppText>
              </AppView>
              {selected ? (
                <RadioIndicator selected />
              ) : (
                <Icon name="chevron.right" size={18} tone="muted" />
              )}
            </AppPressable>
          </AppView>
        ) : (
          <AppView row className="items-center gap-3.5 px-4 py-3.5 opacity-60">
            <AppView
              center
              className="h-9 w-[54px] shrink-0 rounded-xl border border-border/80 bg-surface"
            >
              <Icon name="credit-card" size={20} tone="foreground" />
            </AppView>
            <AppText className="flex-1 text-label-md font-semibold text-foreground">
              {t('wallet.creditDebitCard')}
            </AppText>
            <StatusTag label={t('common.soon')} tone="neutral" />
          </AppView>
        )}
      </AppView>
    </AnimatedView>
  );
}

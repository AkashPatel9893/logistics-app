import type { ReactNode } from 'react';

import { AppImage } from '@/components/media';
import {
  AppPressable,
  AppText,
  AppView,
  Divider,
  Icon,
  IconBadge,
  StatusTag,
  type IconName,
} from '@/components/ui';
import { PAYMENT_LOGOS } from '@/constants/payment-logos';
import { useTranslation } from '@/lib/i18n';
import type { ThemeColor } from '@/theme/use-theme-color';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';

interface MethodListRowProps {
  leading: ReactNode;
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  onPress?: () => void;
  isLast?: boolean;
}

function MethodListRow({
  leading,
  title,
  subtitle,
  trailing,
  onPress,
  isLast = false,
}: MethodListRowProps) {
  const rowContent = (
    <AppView row className="items-center gap-3.5 px-4 py-4">
      {leading}
      <AppView className="min-w-0 flex-1">
        <AppText numberOfLines={1} className="text-label-md font-semibold text-foreground">
          {title}
        </AppText>
        {subtitle ? (
          <AppText numberOfLines={1} className="mt-0.5 text-label-sm text-muted">
            {subtitle}
          </AppText>
        ) : null}
      </AppView>
      {trailing}
    </AppView>
  );

  return (
    <AppView>
      {onPress ? (
        <AppPressable
          onPress={onPress}
          pressScale={0.99}
          accessibilityRole="button"
          accessibilityLabel={title}
          className="active:bg-surface-muted/60"
        >
          {rowContent}
        </AppPressable>
      ) : (
        rowContent
      )}
      {!isLast ? <Divider className="ml-[74px]" /> : null}
    </AppView>
  );
}

function SmallIconBadge({ icon, tone, tint }: { icon: IconName; tone: ThemeColor; tint: string }) {
  return (
    <IconBadge
      name={icon}
      tone={tone}
      iconSize={20}
      className={cn('size-11 shrink-0 rounded-xl', tint)}
    />
  );
}

export interface OnlineMethodsViewProps {
  balance: number | null;
  onHold?: number;
  cardsEnabled: boolean | null;
  bankCount: number;
  walletCount: number;
  onAddMoney: () => void;
}

/**
 * Clean, airy breakdown of online payment options for Wallet → Pay online.
 */
export function OnlineMethodsView({
  balance,
  onHold = 0,
  cardsEnabled,
  bankCount,
  walletCount,
  onAddMoney,
}: OnlineMethodsViewProps) {
  const { t } = useTranslation();
  const netbankingSubtitle =
    bankCount > 0 || walletCount > 0
      ? [
          bankCount > 0 ? t('wallet.banksCount', { count: bankCount }) : null,
          walletCount > 0 ? t('wallet.walletsCount', { count: walletCount }) : null,
        ]
          .filter(Boolean)
          .join(' & ')
      : t('wallet.majorBanksWallets');

  return (
    <AppView>
      <AppView className="overflow-hidden rounded-3xl border border-border/60 bg-surface shadow-card-subtle">
        <MethodListRow
          leading={
            <AppView
              center
              className="size-11 shrink-0 overflow-hidden rounded-xl border border-border/80 bg-surface px-1"
            >
              <AppImage
                source={PAYMENT_LOGOS.upi}
                contentFit="contain"
                transition={0}
                className="size-full"
              />
            </AppView>
          }
          title="UPI"
          subtitle={t('wallet.upiAppsSubtitle')}
        />

        <MethodListRow
          leading={<SmallIconBadge icon="globe" tone="foreground" tint="bg-surface-muted" />}
          title={t('wallet.netbankingWallets')}
          subtitle={netbankingSubtitle}
        />

        <MethodListRow
          leading={<SmallIconBadge icon="credit-card" tone="foreground" tint="bg-surface-muted" />}
          title={t('wallet.creditDebitCard')}
          subtitle={cardsEnabled === true ? t('wallet.cardsOnEasebuzz') : undefined}
          trailing={
            cardsEnabled === true ? (
              <StatusTag label={t('common.active')} tone="success" />
            ) : cardsEnabled === false ? (
              <StatusTag label={t('common.soon')} tone="neutral" />
            ) : null
          }
        />

        <MethodListRow
          leading={<SmallIconBadge icon="wallet" tone="brand" tint="bg-brand-soft" />}
          title={t('wallet.credits')}
          subtitle={
            balance !== null
              ? onHold > 0
                ? `${t('wallet.availableBalance', { amount: formatFare(balance) })} · ${t('wallet.onHoldShort', { amount: formatFare(onHold) })}`
                : t('wallet.availableBalance', { amount: formatFare(balance) })
              : t('wallet.instantTripPayment')
          }
          trailing={<Icon name="chevron.right" size={18} tone="muted" />}
          onPress={onAddMoney}
          isLast
        />
      </AppView>

      <AppView row center className="mt-5 gap-1.5">
        <Icon name="lock" size={13} tone="muted" />
        <AppText className="text-label-xs text-muted">{t('wallet.securedByEasebuzz')}</AppText>
      </AppView>
    </AppView>
  );
}

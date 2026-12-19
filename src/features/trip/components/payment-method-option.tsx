import { AppImage } from '@/components/media';
import {
  AppPressable,
  AppText,
  AppView,
  Divider,
  IconBadge,
  QrScanIcon,
  RadioIndicator,
} from '@/components/ui';
import { PAYMENT_LOGOS, type UpiAppId } from '@/constants/payment-logos';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { cn } from '@/utils/cn';

import type { PaymentMode } from '../payment-mode';

const METHOD_STYLE: Record<
  PaymentMode['id'],
  {
    titleKey: TranslationKey;
    hintKey: TranslationKey;
    tint: string;
    tone: 'brand' | 'success' | 'foreground';
  }
> = {
  ONLINE: {
    titleKey: 'payWith.onlineBeforeTrip',
    hintKey: 'payWith.onlineBeforeTripSubtitle',
    tint: 'bg-brand-soft',
    tone: 'brand',
  },
  UPI: {
    titleKey: 'wallet.upiScanPay',
    hintKey: 'payWith.upiHint',
    tint: 'bg-brand-soft',
    tone: 'brand',
  },
  WALLET: {
    titleKey: 'wallet.credits',
    hintKey: 'wallet.instantTripPayment',
    tint: 'bg-brand-soft',
    tone: 'brand',
  },
  CASH: {
    titleKey: 'wallet.cash',
    hintKey: 'payWith.cashHint',
    tint: 'bg-success/15',
    tone: 'success',
  },
};

/** Brand marks shown under "UPI Scan and Pay". Display only: nothing here is selectable. */
const SCAN_AND_PAY_APPS: readonly UpiAppId[] = ['phonepe', 'gpay', 'cred', 'amazonpay'];

function UpiAppIcons() {
  return (
    <AppView row className="mt-2 flex-wrap gap-1.5">
      {SCAN_AND_PAY_APPS.map((app) => (
        <AppView
          key={app}
          center
          className="h-7 w-11 overflow-hidden rounded-lg border border-border/80 bg-white px-1 py-0.5"
        >
          <AppImage
            source={PAYMENT_LOGOS[app]}
            contentFit="contain"
            transition={0}
            className="size-full"
          />
        </AppView>
      ))}
    </AppView>
  );
}

export function PaymentMethodOption({
  mode,
  selected,
  isLast,
  compact = false,
  onPress,
}: {
  mode: PaymentMode;
  selected: boolean;
  isLast: boolean;
  compact?: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const style = METHOD_STYLE[mode.id];
  const title = t(style.titleKey);
  const hint = t(style.hintKey);
  return (
    <AppView className={cn(selected && 'bg-brand-soft/45')}>
      <AppPressable
        onPress={onPress}
        pressScale={0.99}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={`${title}. ${hint}`}
        className={cn(
          'flex-row items-center px-4 active:bg-surface-muted/60',
          compact ? 'py-3' : 'py-4',
        )}
      >
        {mode.id === 'UPI' ? (
          <AppView center className={cn('mr-3.5 size-11 shrink-0 rounded-xl', style.tint)}>
            <QrScanIcon size={20} tone="brand" />
          </AppView>
        ) : (
          <IconBadge
            name={mode.icon}
            size="lg"
            shape="rounded"
            tone={style.tone}
            iconSize={20}
            className={cn('mr-3.5 shrink-0', style.tint)}
          />
        )}
        <AppView className="min-w-0 flex-1 pr-3">
          <AppText className="text-label-md font-semibold text-foreground">{title}</AppText>
          <AppText className="mt-0.5 text-label-sm text-muted">{hint}</AppText>
          {mode.id === 'UPI' && !compact ? <UpiAppIcons /> : null}
        </AppView>
        <RadioIndicator selected={selected} />
      </AppPressable>
      {!isLast ? <Divider className="ml-[74px]" /> : null}
    </AppView>
  );
}

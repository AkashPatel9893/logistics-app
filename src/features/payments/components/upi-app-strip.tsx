import type { ReactNode } from 'react';

import { AppImage } from '@/components/media';
import { AppPressable, AppText, AppView, Icon, RadioIndicator } from '@/components/ui';
import { PAYMENT_LOGOS, type PaymentLogoKey } from '@/constants/payment-logos';
import { cn } from '@/utils/cn';

/** Crisp white bordered logo badge matching Zomato/Swiggy UPI checkout rows. */
export function PaymentLogoTile({ logo, selected }: { logo: PaymentLogoKey; selected?: boolean }) {
  return (
    <AppView
      center
      className={cn(
        'h-9 w-[54px] shrink-0 overflow-hidden rounded-xl border bg-surface px-1.5 py-1',
        selected ? 'border-brand' : 'border-border/80',
      )}
    >
      <AppImage
        source={PAYMENT_LOGOS[logo]}
        contentFit="contain"
        transition={0}
        className="size-full"
      />
    </AppView>
  );
}

export interface UpiOptionRowProps {
  logo: PaymentLogoKey;
  title: string;
  subtitle?: string;
  selected?: boolean;
  actionLabel?: string;
  isLast?: boolean;
  onPress: () => void;
  children?: ReactNode;
}

/** One UPI payment option row inside a rounded checkout card. */
export function UpiOptionRow({
  logo,
  title,
  subtitle,
  selected = false,
  actionLabel,
  isLast = false,
  onPress,
  children,
}: UpiOptionRowProps) {
  return (
    <AppView className={cn(!isLast && 'border-b border-divider', selected && 'bg-brand-soft/45')}>
      <AppPressable
        onPress={onPress}
        pressScale={0.99}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={title}
        className="flex-row items-center gap-3.5 px-4 py-3.5 active:bg-surface-muted/60"
      >
        <PaymentLogoTile logo={logo} selected={selected} />
        <AppView className="min-w-0 flex-1">
          <AppText numberOfLines={1} className="text-label-md font-semibold text-foreground">
            {title}
          </AppText>
          {subtitle ? (
            <AppText numberOfLines={1} className="mt-0.5 text-label-xs text-muted">
              {subtitle}
            </AppText>
          ) : null}
        </AppView>
        {selected ? (
          <RadioIndicator selected />
        ) : actionLabel ? (
          <AppText className="shrink-0 text-label-sm font-bold tracking-wide text-brand">
            {actionLabel}
          </AppText>
        ) : (
          <Icon name="chevron.right" size={18} tone="muted" />
        )}
      </AppPressable>
      {selected && children ? <AppView className="px-4 pb-4">{children}</AppView> : null}
    </AppView>
  );
}

/** Centered uppercase section divider header with optional inline UPI logo. */
export function CheckoutSectionHeader({
  title,
  withUpiLogo = false,
}: {
  title: string;
  withUpiLogo?: boolean;
}) {
  return (
    <AppView row center className="mb-3 mt-6 gap-2">
      {withUpiLogo ? (
        <AppImage
          source={PAYMENT_LOGOS.upi}
          contentFit="contain"
          transition={0}
          className="h-4 w-11"
        />
      ) : null}
      <AppText
        accessibilityRole="header"
        className="text-label-xs font-bold uppercase tracking-[1.6px] text-muted"
      >
        {title}
      </AppText>
    </AppView>
  );
}

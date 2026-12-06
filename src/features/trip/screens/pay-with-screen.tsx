import { AnimatedView, AppScrollView, FocusAwareStatusBar } from '@/components/layout';
import { AppPressable, AppText, AppView, Icon, IconBadge, CloseButton } from '@/components/ui';
import { cn } from '@/utils/cn';
import { enterFromBelow } from '@/theme/motion';
import { goBack, useRouter } from '@/services/navigation';

import {
  loadLastPaymentMode,
  PAYMENT_MODES,
  saveLastPaymentMode,
  type PaymentMode,
} from '../payment-mode';

const METHOD_STYLE: Record<
  PaymentMode['id'],
  { title: string; tint: string; tone: 'background' | 'success' }
> = {
  UPI: { title: 'UPI Scan and Pay', tint: 'bg-foreground', tone: 'background' },
  CASH: { title: 'Cash', tint: 'bg-success/15', tone: 'success' },
};

/**
 * "Pay with", opened from the payment pill on Review booking: a close button, a large title and
 * the payment methods. Tapping one saves it and closes the page (Review booking reads it back).
 */
export function PayWithScreen() {
  const router = useRouter();
  const current = loadLastPaymentMode();
  // UPI first, like the reference.
  const methods = [...PAYMENT_MODES].sort((a) => (a.id === 'UPI' ? -1 : 1));

  const choose = (mode: PaymentMode) => {
    saveLastPaymentMode(mode);
    goBack(router);
  };

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <AppView className="h-14 justify-center px-2">
        <CloseButton onPress={() => goBack(router)} />
      </AppView>

      <AppScrollView contentContainerClassName="px-5 pb-safe-offset-8">
        <AppText
          accessibilityRole="header"
          className="mt-2 text-[36px] font-bold tracking-tight text-foreground"
        >
          Pay with
        </AppText>

        <AppText
          accessibilityRole="header"
          className="mb-2 mt-8 text-[24px] font-bold tracking-tight text-foreground"
        >
          Payment methods
        </AppText>

        {methods.map((mode, index) => {
          const style = METHOD_STYLE[mode.id];
          const isSelected = mode.id === current.id;
          const isLast = index === methods.length - 1;
          return (
            <AnimatedView key={mode.id} entering={enterFromBelow(index)}>
              <AppPressable
                onPress={() => choose(mode)}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                accessibilityLabel={`${style.title}. ${mode.hint}`}
                className="flex-row items-center"
              >
                <IconBadge
                  name={mode.icon}
                  tone={style.tone}
                  iconSize={20}
                  className={cn('mr-4 size-11 rounded-xl', style.tint)}
                />
                <AppView
                  row
                  className={cn('flex-1 items-center py-4', !isLast && 'border-b border-divider')}
                >
                  <AppView className="flex-1 pr-3">
                    <AppText className="text-[16px] font-medium text-foreground">
                      {style.title}
                    </AppText>
                    <AppText className="mt-0.5 text-[14px] text-muted">{mode.hint}</AppText>
                  </AppView>
                  {isSelected ? (
                    <Icon name="checkmark.circle.fill" size={24} tone="foreground" />
                  ) : (
                    <AppView className="size-6 rounded-full border-2 border-border" />
                  )}
                </AppView>
              </AppPressable>
            </AnimatedView>
          );
        })}

        <AppView row className="mt-8 items-start rounded-2xl bg-surface-muted p-4">
          <Icon name="checkmark.shield.fill" size={18} tone="muted" />
          <AppText className="ml-3 flex-1 text-[14px] leading-[19px] text-muted">
            You pay after the delivery is done, in cash to the driver or by scanning their UPI QR
            code.
          </AppText>
        </AppView>
      </AppScrollView>
    </AppView>
  );
}

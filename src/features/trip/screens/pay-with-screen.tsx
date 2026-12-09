import {
  AnimatedView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
  LargeTitleScrollView,
  useLargeTitle,
} from '@/components/layout';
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
  { title: string; tint: string; tone: 'background' | 'success' | 'foreground' }
> = {
  ONLINE: { title: 'Pay online now', tint: 'bg-surface-muted', tone: 'foreground' },
  UPI: { title: 'UPI Scan and Pay', tint: 'bg-foreground', tone: 'background' },
  CASH: { title: 'Cash', tint: 'bg-success/15', tone: 'success' },
};

const GROUPS: { when: PaymentMode['when']; title: string }[] = [
  { when: 'now', title: 'Pay now' },
  { when: 'after', title: 'Pay after delivery' },
];

function MethodOption({
  mode,
  selected,
  isLast,
  index,
  onPress,
}: {
  mode: PaymentMode;
  selected: boolean;
  isLast: boolean;
  index: number;
  onPress: () => void;
}) {
  const style = METHOD_STYLE[mode.id];
  return (
    <AnimatedView entering={enterFromBelow(index)}>
      <AppPressable
        onPress={onPress}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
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
            <AppText className="text-[16px] font-medium text-foreground">{style.title}</AppText>
            <AppText className="mt-0.5 text-[14px] text-muted">{mode.hint}</AppText>
          </AppView>
          {selected ? (
            <AppView center className="size-6 rounded-full bg-foreground">
              <Icon name="checkmark" size={14} tone="background" />
            </AppView>
          ) : (
            <AppView className="size-6 rounded-full border-2 border-border" />
          )}
        </AppView>
      </AppPressable>
    </AnimatedView>
  );
}

/**
 * "Pay with", opened from the payment pill on Review booking: a close button, a large title and
 * the payment methods, grouped into paying online now (Easebuzz, when online payment is on) and
 * paying after delivery. Tapping one saves it and closes the page (Review booking reads it back).
 */
export function PayWithScreen() {
  const router = useRouter();
  const { scrollY, scrollRef, onScroll } = useLargeTitle();
  const current = loadLastPaymentMode();
  const hasOnline = PAYMENT_MODES.some((mode) => mode.when === 'now');
  // UPI before cash, like the reference.
  const sorted = [...PAYMENT_MODES].sort((a) => (a.id === 'UPI' ? -1 : 1));

  const choose = (mode: PaymentMode) => {
    saveLastPaymentMode(mode);
    goBack(router);
  };

  let index = 0;
  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar
        title="Pay with"
        scrollY={scrollY}
        leading={<CloseButton onPress={() => goBack(router)} />}
      />

      <LargeTitleScrollView
        scrollRef={scrollRef}
        onScroll={onScroll}
        contentContainerClassName="px-5 pb-safe-offset-8"
      >
        <LargeTitle title="Pay with" />

        {GROUPS.map((group) => {
          const modes = sorted.filter((mode) => mode.when === group.when);
          if (modes.length === 0) return null;
          return (
            <AppView key={group.when}>
              <AppText
                accessibilityRole="header"
                className="mb-2 mt-8 text-[24px] font-bold tracking-tight text-foreground"
              >
                {hasOnline ? group.title : 'Payment methods'}
              </AppText>
              {modes.map((mode, i) => (
                <MethodOption
                  key={mode.id}
                  mode={mode}
                  selected={mode.id === current.id}
                  isLast={i === modes.length - 1}
                  index={index++}
                  onPress={() => choose(mode)}
                />
              ))}
            </AppView>
          );
        })}

        <AppView row className="mt-8 items-start rounded-2xl bg-surface-muted p-4">
          <Icon name="checkmark.shield.fill" size={18} tone="muted" />
          <AppText className="ml-3 flex-1 text-[14px] leading-[19px] text-muted">
            {hasOnline
              ? 'Pay now and we look for a driver once the payment is done. Or pay after the delivery, in cash to the driver or by scanning their UPI QR code.'
              : 'You pay after the delivery is done, in cash to the driver or by scanning their UPI QR code.'}
          </AppText>
        </AppView>
      </LargeTitleScrollView>
    </AppView>
  );
}

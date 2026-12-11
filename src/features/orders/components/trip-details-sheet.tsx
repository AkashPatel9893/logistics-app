import { chosenMethodLabel } from '../order-stage-labels';
import type { ReactNode } from 'react';

import { AppSpinner } from '@/components/feedback';
import { BookingSheet } from '@/components/feedback/booking-sheet';
import { AppPressable, AppText, AppView, Icon, type IconName } from '@/components/ui';
import type { Order } from '@/types/api-models';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';

import { OrderRoute } from './order-route';

/** A full-width sheet button: `danger` is red text on grey, `primary` the inverted solid one. */
export function SheetActionButton({
  label,
  tone,
  onPress,
  loading = false,
  disabled = false,
}: {
  label: string;
  tone: 'danger' | 'primary';
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  return (
    <AppPressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={cn(
        'h-14 items-center justify-center rounded-2xl',
        tone === 'danger' ? 'bg-surface-muted' : 'bg-foreground',
        disabled && 'opacity-50',
      )}
    >
      {loading ? (
        <AppSpinner size="small" />
      ) : (
        <AppText
          className={cn(
            'text-label-lg font-semibold',
            tone === 'danger' ? 'text-danger' : 'text-background',
          )}
        >
          {label}
        </AppText>
      )}
    </AppPressable>
  );
}

function DetailRow({
  icon,
  title,
  subtitle,
  action,
  onAction,
  className,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <AppView row className={cn('-mx-5 items-center border-t border-divider px-5 py-4', className)}>
      <Icon name={icon} size={20} tone="foreground" />
      <AppView className="ml-4 flex-1 pr-3">
        <AppText className="text-label-md font-medium text-foreground">{title}</AppText>
        {subtitle ? (
          <AppText className="mt-0.5 text-label-sm text-muted">{subtitle}</AppText>
        ) : null}
      </AppView>
      {action ? (
        <AppPressable
          onPress={onAction}
          disabled={!onAction}
          accessibilityRole="button"
          className="rounded-full bg-surface-muted px-4 py-2.5"
        >
          {typeof action === 'string' ? (
            <AppText className="text-label-md font-medium text-foreground">{action}</AppText>
          ) : (
            action
          )}
        </AppPressable>
      ) : null}
    </AppView>
  );
}

export interface TripDetailsSheetProps {
  visible: boolean;
  onClose: () => void;
  order: Order;
  /** The pickup PIN while the driver is heading to (or at) the pickup. */
  pin?: string | null;
  isCancellable: boolean;
  isCancelling: boolean;
  isSharing: boolean;
  onCancel: () => void;
  onShare: () => void;
  onHelp: () => void;
}

/**
 * Trip details, opened from a "···" button: the route, the PIN, the total with how you'll pay,
 * share and help rows, then "Cancel trip" and "Close".
 */
export function TripDetailsSheet({
  visible,
  onClose,
  order,
  pin,
  isCancellable,
  isCancelling,
  isSharing,
  onCancel,
  onShare,
  onHelp,
}: TripDetailsSheetProps) {
  const rawMethod = order.payment.methodLabel.trim();
  const method =
    rawMethod && rawMethod !== '—' ? rawMethod : chosenMethodLabel(order.payment.chosenMethod);
  const timing =
    order.payment.timing === 'on-pickup'
      ? 'pay at pickup'
      : order.payment.timing === 'on-delivery'
        ? 'pay at drop'
        : null;
  const total = order.pricing.payable != null ? order.pricing.payable + order.tipTotal : null;

  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      size="full"
      title="Trip details"
      subtitle={`Booking #${order.number}`}
      footer={
        <AppView className="gap-3">
          {isCancellable ? (
            <SheetActionButton
              label="Cancel trip"
              tone="danger"
              loading={isCancelling}
              onPress={onCancel}
            />
          ) : null}
          <SheetActionButton label="Close" tone="primary" onPress={onClose} />
        </AppView>
      }
    >
      <AppView className="pb-4">
        <OrderRoute order={order} />
      </AppView>

      {pin ? (
        <AppView row className="-mx-5 items-center bg-brand/10 px-5 py-4">
          <Icon name="lock.fill" size={20} tone="brand" />
          <AppView className="ml-4 flex-1 pr-3">
            <AppText className="text-label-md font-medium text-foreground">Your PIN</AppText>
            <AppText className="mt-0.5 text-label-sm text-muted">
              Share PIN with your driver
            </AppText>
          </AppView>
          <AppView className="rounded-full bg-brand px-4 py-1.5">
            <AppText className="text-heading-sm font-bold tracking-[3px] text-brand-foreground">
              {pin}
            </AppText>
          </AppView>
        </AppView>
      ) : null}

      <DetailRow
        icon={/^cash$/i.test(method) ? 'banknote' : 'indianrupeesign.circle.fill'}
        title={total != null ? formatFare(total) : 'Fare unavailable'}
        subtitle={[method, timing].filter(Boolean).join(' · ')}
        className={pin ? 'border-t-0' : undefined}
      />
      {order.goodsLabel ? (
        <DetailRow
          icon="shippingbox.fill"
          title={order.goodsLabel}
          subtitle="What you're sending"
        />
      ) : null}
      <DetailRow
        icon="square.and.arrow.up"
        title="Share trip status"
        action={isSharing ? <AppSpinner size="small" /> : 'Share'}
        onAction={isSharing ? undefined : onShare}
      />
      <DetailRow
        icon="questionmark.circle"
        title="Need help?"
        action="Get help"
        onAction={onHelp}
      />
    </BookingSheet>
  );
}

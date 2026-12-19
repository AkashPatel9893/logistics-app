import { BookingSheet } from '@/components/feedback/booking-sheet';
import {
  ActionPill,
  AppText,
  AppView,
  Button,
  Icon,
  StatusTag,
  type IconName,
} from '@/components/ui';
import type { Order } from '@/types/api-models';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';

import { getOrderPayableTotal } from '../order-amount';
import { formatPaymentMethodLabel, formatPaymentSplitLine } from '../order-stage-labels';
import { OrderDocumentsCard } from './order-documents-card';
import { OrderRoute } from './order-route';

/** A full-width sheet button: `danger` is red text on soft red/muted, `primary` is solid inverse. */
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
    <Button
      label={label}
      variant={tone === 'danger' ? 'destructive-soft' : 'primary'}
      size="lg"
      loading={loading}
      disabled={disabled}
      onPress={onPress}
    />
  );
}

function DetailRow({
  icon,
  title,
  subtitle,
  actionLabel,
  actionLoading = false,
  onAction,
  className,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionLoading?: boolean;
  onAction?: () => void;
  className?: string;
}) {
  return (
    <AppView row className={cn('-mx-5 items-center border-t border-divider px-5 py-4', className)}>
      <AppView className="w-7 items-center">
        <Icon name={icon} size={20} tone="foreground" />
      </AppView>
      <AppView className="ml-3.5 flex-1 pr-3">
        <AppText className="text-label-md font-medium text-foreground">{title}</AppText>
        {subtitle ? (
          <AppText className="mt-0.5 text-label-sm text-muted">{subtitle}</AppText>
        ) : null}
      </AppView>
      {actionLabel && onAction ? (
        <ActionPill
          label={actionLabel}
          variant="muted"
          size="md"
          loading={actionLoading}
          onPress={onAction}
        />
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
 * commercial documents, share and help rows, then "Cancel trip" and "Close".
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
  const method = formatPaymentMethodLabel(order);
  const splitLine = formatPaymentSplitLine(order);
  const isFullWallet =
    order.paymentSplit?.paymentSplitMode === 'wallet' ||
    (order.paymentSplit != null &&
      order.paymentSplit.walletPart > 0 &&
      order.paymentSplit.cashPart <= 0);
  const timing = isFullWallet
    ? null
    : order.payment.timing === 'on-pickup'
      ? 'pay at pickup'
      : order.payment.timing === 'on-delivery'
        ? 'pay at drop'
        : null;
  const total = getOrderPayableTotal(order);
  const paymentSubtitle = [method, timing].filter(Boolean).join(' · ');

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
      {order.isPriority ? (
        <AppView className="mb-3">
          <StatusTag label="Priority" tone="brand" />
        </AppView>
      ) : null}

      <AppView className="pb-4">
        <OrderRoute order={order} />
      </AppView>

      {pin ? (
        <AppView row className="-mx-5 items-center bg-brand/10 px-5 py-4">
          <AppView className="w-7 items-center">
            <Icon name="lock.fill" size={20} tone="brand" />
          </AppView>
          <AppView className="ml-3.5 flex-1 pr-3">
            <AppText className="text-label-md font-medium text-foreground">Your PIN</AppText>
            <AppText className="mt-0.5 text-label-sm text-muted">
              Share PIN with your driver
            </AppText>
          </AppView>
          <AppView className="shrink-0 rounded-full bg-brand py-1.5 pl-[19px] pr-4">
            <AppText className="text-heading-sm font-bold tabular-nums tracking-[3px] text-brand-foreground">
              {pin}
            </AppText>
          </AppView>
        </AppView>
      ) : null}

      <DetailRow
        icon={
          /^cash$/i.test(method)
            ? 'banknote'
            : /wallet/i.test(method)
              ? 'wallet'
              : 'indianrupeesign.circle.fill'
        }
        title={total != null ? formatFare(total) : 'Fare unavailable'}
        subtitle={splitLine ? `${paymentSubtitle}\n${splitLine}` : paymentSubtitle}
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
        actionLabel="Share"
        actionLoading={isSharing}
        onAction={onShare}
      />
      <DetailRow
        icon="questionmark.circle"
        title="Need help?"
        actionLabel="Get help"
        onAction={onHelp}
      />
      <OrderDocumentsCard order={order} compact />
    </BookingSheet>
  );
}

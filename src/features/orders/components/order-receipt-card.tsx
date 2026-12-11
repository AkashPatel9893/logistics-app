import { chosenMethodLabel } from '../order-stage-labels';
import type { ReactNode } from 'react';

import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import type { Order } from '@/types/api-models';
import { getErrorMessage } from '@/utils/error';
import { formatFare } from '@/utils/format';
import { placeLine } from '@/utils/place-line';
import { Alert } from '@/services/native/native';

import { useOpenInvoicePdf, useOrderInvoice } from '../hooks/use-order-actions';
import { orderDateTime } from '../order-dates';

const SCALLOPS = 16;
const DASHES = 22;
/** Cut-outs are plain page-coloured circles (no outline), so the edge reads as torn paper. */
const CUTOUT = 'rounded-full bg-background';

function ReceiptRow({
  label,
  align = 'start',
  children,
}: {
  label: string;
  align?: 'start' | 'center';
  children: ReactNode;
}) {
  return (
    <AppView
      row
      className={
        align === 'center'
          ? 'items-center justify-between gap-4 py-1.5'
          : 'items-start justify-between gap-4 py-1.5'
      }
    >
      <AppText className="shrink-0 text-label-sm text-muted">{label}</AppText>
      <AppView className="flex-1 items-end">{children}</AppView>
    </AppView>
  );
}

function ReceiptValue({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <AppText numberOfLines={2} className={className ?? 'text-right text-label-sm text-foreground'}>
      {children}
    </AppText>
  );
}

function Divider() {
  return <AppView className="my-3 h-px bg-divider" />;
}

/**
 * A delivered trip's receipt, drawn as a paper ticket: a scalloped top edge, the drop place,
 * the total (one amount, never a breakdown), how it was paid, the trip date and invoice number,
 * then a torn-off foot with the thank-you line and the invoice PDF link.
 */
export function OrderReceiptCard({ order }: { order: Order }) {
  const invoiceQuery = useOrderInvoice(order.id, true);
  const openPdf = useOpenInvoicePdf();
  const invoice = invoiceQuery.data;

  const invoiceTotal = invoice ? Number(invoice.total_amount) : null;
  const total =
    invoiceTotal != null && Number.isFinite(invoiceTotal)
      ? invoiceTotal
      : order.pricing.payable != null
        ? order.pricing.payable + order.tipTotal
        : null;
  const rawMethod = order.payment.methodLabel.trim();
  const method =
    rawMethod && rawMethod !== '—' ? rawMethod : chosenMethodLabel(order.payment.chosenMethod);
  const isCash = /^cash$/i.test(method);
  const deliveredTo = placeLine(order.drop.label, order.drop.street) || order.drop.label;

  return (
    <AppView className="overflow-hidden rounded-3xl bg-grouped">
      <AppView row className="absolute inset-x-3 -top-2 z-10 justify-between">
        {Array.from({ length: SCALLOPS }, (_, index) => (
          <AppView key={index} className={`size-4 ${CUTOUT}`} />
        ))}
      </AppView>

      <AppView className="px-5 pb-4 pt-7">
        <AppText
          accessibilityRole="header"
          className="text-center text-heading-xs font-bold tracking-tight text-foreground"
        >
          Payment receipt
        </AppText>
        <Divider />
        <ReceiptRow label="Delivered to">
          <ReceiptValue>{deliveredTo}</ReceiptValue>
        </ReceiptRow>
        <ReceiptRow label="Total" align="center">
          <ReceiptValue className="text-right text-label-lg font-bold tabular-nums text-foreground">
            {total != null ? formatFare(total) : 'N/A'}
          </ReceiptValue>
        </ReceiptRow>
        <Divider />
        <ReceiptRow label="Payment method" align="center">
          <AppView row className="items-center gap-2">
            <AppView
              center
              className={`h-6 rounded-md px-1.5 ${isCash ? 'bg-success/15' : 'bg-foreground'}`}
            >
              <Icon
                name={isCash ? 'banknote' : 'indianrupeesign.circle.fill'}
                size={14}
                tone={isCash ? 'success' : 'background'}
              />
            </AppView>
            <ReceiptValue>{isCash ? 'Cash' : method}</ReceiptValue>
          </AppView>
        </ReceiptRow>
        <ReceiptRow label="Trip date">
          <ReceiptValue>{orderDateTime(order.createdAt) ?? '—'}</ReceiptValue>
        </ReceiptRow>
        <Divider />
        <ReceiptRow label={invoice ? 'Invoice no.' : 'Order no.'}>
          <ReceiptValue className="text-right text-label-sm font-semibold tabular-nums text-foreground">
            #{invoice?.invoice_number ?? order.number}
          </ReceiptValue>
        </ReceiptRow>
      </AppView>

      <AppView row className="h-5 items-center">
        <AppView className={`-ml-2.5 size-5 ${CUTOUT}`} />
        <AppView row className="flex-1 justify-between px-3">
          {Array.from({ length: DASHES }, (_, index) => (
            <AppView key={index} className="h-px w-1.5 bg-border-strong" />
          ))}
        </AppView>
        <AppView className={`-mr-2.5 size-5 ${CUTOUT}`} />
      </AppView>

      <AppView className="items-center px-5 pb-4 pt-3">
        <AppText className="text-center text-label-sm text-subtle">
          Thank you for shipping with Ryno!
        </AppText>
        {invoice ? (
          <AppPressable
            onPress={() =>
              openPdf.mutate(order.id, {
                onError: (error) => Alert.alert('Invoice', getErrorMessage(error)),
              })
            }
            disabled={openPdf.isPending}
            accessibilityRole="button"
            accessibilityLabel="Download invoice PDF"
            className="mt-1 min-h-11 flex-row items-center justify-center gap-1.5"
          >
            <AppText className="text-center text-label-sm font-semibold text-foreground underline">
              {openPdf.isPending ? 'Opening invoice…' : 'Download invoice (PDF)'}
            </AppText>
          </AppPressable>
        ) : invoiceQuery.isError ? (
          <AppPressable
            onPress={() => void invoiceQuery.refetch()}
            className="mt-1 min-h-11 justify-center"
          >
            <AppText className="text-center text-label-sm text-muted">
              {'status' in invoiceQuery.error && invoiceQuery.error.status === 404
                ? 'Invoice not available yet.'
                : 'Could not load the invoice. Tap to retry.'}
            </AppText>
          </AppPressable>
        ) : null}
      </AppView>
    </AppView>
  );
}

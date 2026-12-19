import { request } from '@/services/api/client';

import {
  PAYMENT_RETURN_URL,
  type CheckoutMethod,
  type CheckoutOption,
  type CheckoutOptions,
  type GatewayCheckoutMethod,
  type NextAction,
  type PaymentRecord,
  type PaymentRefund,
  type PaymentState,
} from '../payment-types';

/**
 * Backend Easebuzz upstream timeout is 20s and `start_seamless` makes two sequential Easebuzz
 * calls (`initiateLink` + `initiate_seamless_payment`), so payment calls need >40s headroom.
 */
const PAYMENT_TIMEOUT_MS = 45_000;

interface RawPaymentRefund {
  id: string;
  refund_reference?: string | null;
  kind?: string | null;
  destination?: string | null;
  amount?: number | string | null;
  status?: string | null;
  reason?: string | null;
  requested_at?: string | null;
  processed_at?: string | null;
}

interface RawPayment {
  id: string;
  order_id?: string | null;
  payment_reference?: string | null;
  purpose?: string | null;
  amount: number | string;
  refunded_amount?: number | string | null;
  status: string;
  paid_at?: string | null;
  failure_code?: string | null;
  refunds?: RawPaymentRefund[] | null;
}

interface RawOption {
  code: string;
  label?: string | null;
  popular?: boolean | null;
}

interface RawOptions {
  upi_intent?: boolean | null;
  upi_collect?: boolean | null;
  cards?: boolean | null;
  netbanking?: RawOption[] | null;
  wallets?: RawOption[] | null;
}

interface RawStart {
  next_action?: {
    type?: string;
    upi_uri?: string | null;
    url?: string | null;
    expires_at?: string | null;
  } | null;
}

const PAID = new Set(['SUCCESS', 'PARTIALLY_REFUNDED', 'REFUNDED']);
const FAILED = new Set(['FAILED', 'CANCELLED']);

function stateOf(status: string, failureCode?: string | null): PaymentState {
  if (PAID.has(status)) return 'paid';
  if (status === 'CANCELLED' && failureCode === 'SWITCHED_TO_CASH') return 'switched_to_cash';
  if (FAILED.has(status)) return 'failed';
  return 'open';
}

function mapRefund(raw: RawPaymentRefund): PaymentRefund {
  return {
    id: String(raw.id),
    refundReference: raw.refund_reference ? String(raw.refund_reference) : '',
    kind: raw.kind ? String(raw.kind) : '',
    destination: raw.destination ? String(raw.destination) : '',
    amount: Number(raw.amount ?? 0) || 0,
    status: raw.status ? String(raw.status) : '',
    reason: raw.reason ? String(raw.reason) : '',
    requestedAt: raw.requested_at ?? '',
    processedAt: raw.processed_at ?? null,
  };
}

function mapPayment(raw: RawPayment): PaymentRecord {
  return {
    id: String(raw.id),
    orderId: raw.order_id ? String(raw.order_id) : null,
    paymentReference: raw.payment_reference ? String(raw.payment_reference) : null,
    purpose: raw.purpose ? String(raw.purpose) : null,
    amount: Number(raw.amount) || 0,
    refundedAmount: Number(raw.refunded_amount ?? 0) || 0,
    status: raw.status,
    state: stateOf(raw.status, raw.failure_code),
    paidAt: raw.paid_at ?? null,
    failureCode: raw.failure_code ?? null,
    refunds: (raw.refunds ?? []).map(mapRefund),
  };
}

function mapOptions(list: RawOption[] | null | undefined): CheckoutOption[] {
  return (list ?? [])
    .filter((o) => typeof o.code === 'string' && o.code.length > 0)
    .map((o) => ({ code: o.code, label: o.label?.trim() || o.code, popular: o.popular === true }));
}

function mapNextAction(raw: RawStart): NextAction {
  const action = raw.next_action;
  if (action?.type === 'upi_intent' && action.upi_uri) {
    return { type: 'upi_intent', upiUri: action.upi_uri };
  }
  if (action?.type === 'upi_collect') {
    return { type: 'upi_collect', expiresAt: action.expires_at ?? null };
  }
  if (action?.type === 'redirect' && action.url) return { type: 'redirect', url: action.url };
  throw new Error('The payment could not be started. Please try another method.');
}

/** Easebuzz's `payment_mode` family for each gateway method, as the backend expects it. */
function methodBody(method: GatewayCheckoutMethod): Record<string, string> {
  switch (method.kind) {
    case 'UPI_INTENT':
      return { method: 'UPI_INTENT' };
    case 'UPI_COLLECT':
      return { method: 'UPI_COLLECT', vpa: method.vpa.trim() };
    case 'CARD':
      return { method: 'CARD' };
    case 'NETBANKING':
      return { method: 'NETBANKING', bank_code: method.bankCode };
    case 'WALLET':
      return { method: 'WALLET', bank_code: method.bankCode };
  }
}

/** Our backend's `payment_method_type` for checkout payments (`WALLET` captures Ryno credits directly). */
function methodType(method: CheckoutMethod): 'UPI' | 'CARD' | 'NETBANKING' | 'WALLET' {
  if (method.kind === 'RYNO_WALLET') return 'WALLET';
  if (method.kind === 'CARD') return 'CARD';
  return method.kind === 'UPI_INTENT' || method.kind === 'UPI_COLLECT' ? 'UPI' : 'NETBANKING';
}

export const paymentsApi = {
  options: async (signal?: AbortSignal): Promise<CheckoutOptions> => {
    const raw = await request<RawOptions>({ url: '/payments/easebuzz/options', signal });
    return {
      upiIntent: raw.upi_intent !== false,
      upiCollect: raw.upi_collect !== false,
      cards: raw.cards === true,
      netbanking: mapOptions(raw.netbanking),
      wallets: mapOptions(raw.wallets),
    };
  },

  /** One live payment per order: the backend returns the open one instead of charging twice. */
  createForOrder: async (
    orderId: string,
    method: CheckoutMethod,
    idempotencyKey: string,
  ): Promise<PaymentRecord> =>
    mapPayment(
      await request<RawPayment>({
        method: 'POST',
        url: '/payments',
        headers: { 'Idempotency-Key': idempotencyKey },
        data: { order_id: orderId, payment_method_type: methodType(method) },
        timeout: PAYMENT_TIMEOUT_MS,
      }),
    ),

  createTopup: async (
    amount: number,
    method: GatewayCheckoutMethod,
    idempotencyKey: string,
  ): Promise<PaymentRecord> =>
    mapPayment(
      await request<RawPayment>({
        method: 'POST',
        url: '/wallet/topups/online',
        headers: { 'Idempotency-Key': idempotencyKey },
        data: { amount, payment_method_type: methodType(method) },
        timeout: PAYMENT_TIMEOUT_MS,
      }),
    ),

  /** The backend requires its own key here too: a retry replays the same attempt. */
  start: async (
    paymentId: string,
    method: GatewayCheckoutMethod,
    idempotencyKey: string,
  ): Promise<NextAction> =>
    mapNextAction(
      await request<RawStart>({
        method: 'POST',
        url: `/payments/${paymentId}/easebuzz/start`,
        headers: { 'Idempotency-Key': idempotencyKey },
        data: { ...methodBody(method), return_url: PAYMENT_RETURN_URL },
        timeout: PAYMENT_TIMEOUT_MS,
      }),
    ),

  /** Re-opens a `FAILED` payment for a fresh attempt (also moves prepaid `PAYMENT_FAILED` orders back to `PAYMENT_PENDING`). */
  retry: async (paymentId: string): Promise<PaymentRecord> =>
    mapPayment(
      await request<RawPayment>({
        method: 'POST',
        url: `/payments/${paymentId}/retry`,
        timeout: PAYMENT_TIMEOUT_MS,
      }),
    ),

  /** Asks the server to check with Easebuzz. The app's own "paid" is never trusted. */
  sync: async (paymentId: string): Promise<PaymentRecord> =>
    mapPayment(
      await request<RawPayment>({
        method: 'POST',
        url: `/payments/${paymentId}/sync`,
        timeout: PAYMENT_TIMEOUT_MS,
      }),
    ),

  get: async (paymentId: string, signal?: AbortSignal): Promise<PaymentRecord> =>
    mapPayment(await request<RawPayment>({ url: `/payments/${paymentId}`, signal })),
};

/**
 * Online payments through Easebuzz's seamless (custom UI) flow. The app never talks to Easebuzz:
 * it sends the chosen method to our backend, which holds the key and salt, makes the hash and the
 * access key, and answers with one next step for the app (see BACKEND_TODO.md, "Easebuzz").
 */

import type { UpiAppId } from '@/constants/payment-logos';

/** The methods our own checkout offers (cards open Easebuzz's hosted card-only page). */
export type CheckoutMethod =
  | { kind: 'RYNO_WALLET' }
  | { kind: 'UPI_INTENT'; app?: UpiAppId }
  | { kind: 'UPI_COLLECT'; vpa: string }
  | { kind: 'CARD' }
  | { kind: 'NETBANKING'; bankCode: string; label: string }
  | { kind: 'WALLET'; bankCode: string; label: string };

/** Gateway methods that go through Easebuzz (Ryno credits capture directly on `POST /payments`). */
export type GatewayCheckoutMethod = Exclude<CheckoutMethod, { kind: 'RYNO_WALLET' }>;

export type CheckoutMethodKind = CheckoutMethod['kind'];

/** What the app does after the backend started the Easebuzz payment. */
export type NextAction =
  | { type: 'upi_intent'; upiUri: string }
  | { type: 'upi_collect'; expiresAt: string | null }
  | { type: 'redirect'; url: string };

/** What the money is for: an order (prepaid or after delivery) or Ryno credits. */
export type CheckoutTarget = { kind: 'order'; orderId: string } | { kind: 'topup'; amount: number };

export type PaymentState = 'open' | 'paid' | 'switched_to_cash' | 'failed';

export type PaymentPurpose =
  'ORDER' | 'ORDER_PREPAYMENT' | 'ORDER_POSTPAYMENT' | 'WALLET_TOPUP' | string;

export interface PaymentRefund {
  id: string;
  refundReference: string;
  kind: string;
  destination: string;
  amount: number;
  status: string;
  reason: string;
  requestedAt: string;
  processedAt: string | null;
}

export interface PaymentRecord {
  id: string;
  orderId: string | null;
  paymentReference: string | null;
  purpose: PaymentPurpose | null;
  amount: number;
  refundedAmount: number;
  status: string;
  state: PaymentState;
  paidAt: string | null;
  failureCode: string | null;
  refunds: PaymentRefund[];
}

export interface CheckoutOption {
  code: string;
  label: string;
  popular: boolean;
}

export interface CheckoutOptions {
  upiIntent: boolean;
  upiCollect: boolean;
  cards: boolean;
  netbanking: CheckoutOption[];
  wallets: CheckoutOption[];
}

/** Ryno's deep link the backend's success/failure page sends the in-app browser to. */
export const PAYMENT_RETURN_URL = 'ryno://payments/return';

/** A UPI ID: name@handle (matches backend `payment/checkout.py` VPA_PATTERN). */
export const VPA_PATTERN = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,64}$/;

export const TOPUP_PRESETS = [200, 500, 1000, 2000] as const;
export const TOPUP_MIN = 10;
export const TOPUP_MAX = 10000;

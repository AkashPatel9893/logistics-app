import { type IconName } from '@/components/ui';
import { STORAGE_KEYS } from '@/constants/storage-keys';
import { kvStorage } from '@/services/storage';
import type { OrderPaymentPreview, PaymentSplitMode } from '@/types/api-models';

export type PaymentModeId = 'CASH' | 'UPI' | 'WALLET' | 'ONLINE';
export type BookingPaymentSelection = PaymentMode | 'credits';

export interface PaymentMode {
  id: PaymentModeId;
  label: string;
  hint: string;
  icon: IconName;
  /** "now": prepaid online before booking (not yet accepted by POST /orders). "after": paid after delivery. */
  when: 'now' | 'after';
}

/**
 * Payment modes accepted by backend `POST /orders` (`ChosenPaymentMethod = CASH | UPI`).
 * Backend rejects `payment_method: "ONLINE"` with HTTP 422 on order creation — online payment
 * (UPI apps, cards, netbanking, Ryno credits) is available on active trips and after delivery.
 */
export const PAYMENT_MODES: readonly PaymentMode[] = [
  {
    id: 'CASH',
    label: 'Cash',
    hint: 'Pay the driver directly with cash or their own UPI (not Ryno UPI)',
    icon: 'banknote',
    when: 'after',
  },
  {
    id: 'UPI',
    label: 'UPI',
    hint: "Pay with any UPI app or scan the driver's QR at drop-off",
    icon: 'iphone',
    when: 'after',
  },
];

export const CASH_PAYMENT_MODE = PAYMENT_MODES[0];

const LAST_PAYMENT_MODE_KEY = STORAGE_KEYS.LAST_PAYMENT_MODE;

export function loadLastPaymentMode(): PaymentMode {
  const id = kvStorage.getString(LAST_PAYMENT_MODE_KEY);
  return PAYMENT_MODES.find((mode) => mode.id === id) ?? CASH_PAYMENT_MODE;
}

export function saveLastPaymentMode(mode: PaymentMode): void {
  const allowed = PAYMENT_MODES.find((item) => item.id === mode.id);
  if (!allowed) return;
  kvStorage.setString(LAST_PAYMENT_MODE_KEY, allowed.id);
}

export function clearLastPaymentMode(): void {
  kvStorage.delete(LAST_PAYMENT_MODE_KEY);
}

export interface ConfirmedWalletSplit {
  walletPart: number;
  cashPart: number;
}

export interface BookingPaymentStateInput {
  fare: number | null;
  preview: OrderPaymentPreview | null;
  walletAvailableBalance: number | null;
  walletBalanceError: boolean;
  isQuotePlaceholder: boolean;
  onlinePaymentsEnabled: boolean;
  onHold: number;
  paymentMode: BookingPaymentSelection | null;
  paymentDraft: BookingPaymentSelection | null;
  confirmedSplit: ConfirmedWalletSplit | null;
  savedNonWalletMode: PaymentMode;
}

export function deriveBookingPaymentState(input: BookingPaymentStateInput) {
  const availableBalance = input.preview
    ? input.preview.walletBalance
    : input.walletBalanceError
      ? null
      : input.walletAvailableBalance;
  const walletPart = input.preview
    ? input.preview.walletPart
    : availableBalance !== null && input.fare !== null
      ? Math.min(availableBalance, input.fare)
      : 0;
  const cashPart = input.preview
    ? input.preview.cashPart
    : input.fare !== null
      ? Math.max(0, input.fare - walletPart)
      : 0;
  const splitMode: PaymentSplitMode | null = input.preview
    ? input.preview.paymentSplitMode
    : availableBalance !== null && availableBalance > 0 && input.fare !== null && input.fare > 0
      ? availableBalance >= input.fare
        ? 'wallet'
        : 'split'
      : null;
  const canUseWallet =
    !input.isQuotePlaceholder &&
    (splitMode === 'wallet' || splitMode === 'split') &&
    walletPart > 0;
  const showCreditsOption =
    input.onlinePaymentsEnabled ||
    (availableBalance !== null && availableBalance > 0) ||
    input.onHold > 0;
  const defaultPaymentMode: BookingPaymentSelection =
    splitMode === 'wallet' && canUseWallet ? 'credits' : input.savedNonWalletMode;
  const activePaymentMode =
    input.paymentMode === 'credits' && !canUseWallet
      ? input.savedNonWalletMode
      : (input.paymentMode ?? defaultPaymentMode);
  const pendingMode = input.paymentDraft ?? activePaymentMode;
  const sheetSelection =
    pendingMode === 'credits' && !canUseWallet ? input.savedNonWalletMode : pendingMode;
  const usingCredits = activePaymentMode === 'credits';
  const hasConfirmedCurrentSplit =
    input.confirmedSplit !== null &&
    canUseWallet &&
    input.confirmedSplit.walletPart === walletPart &&
    input.confirmedSplit.cashPart === cashPart;
  const splitChangedAfterConfirm =
    input.confirmedSplit !== null &&
    (input.paymentMode === 'credits' || usingCredits) &&
    !hasConfirmedCurrentSplit;
  const needsSplitConfirmation =
    splitChangedAfterConfirm || (usingCredits && !hasConfirmedCurrentSplit);

  return {
    availableBalance,
    walletPart,
    cashPart,
    splitMode,
    canUseWallet,
    showCreditsOption,
    activePaymentMode,
    sheetSelection,
    usingCredits,
    splitChangedAfterConfirm,
    needsSplitConfirmation,
  };
}

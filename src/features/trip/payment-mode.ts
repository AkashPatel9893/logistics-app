import { type IconName } from '@/components/ui';
import { STORAGE_KEYS } from '@/constants/storage-keys';
import { kvStorage } from '@/services/storage';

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

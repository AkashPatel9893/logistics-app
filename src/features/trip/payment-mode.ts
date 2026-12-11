import { type IconName } from '@/components/ui';
import { PREPAID_ONLINE_ENABLED } from '@/constants/env';
import { STORAGE_KEYS } from '@/constants/storage-keys';
import { kvStorage } from '@/services/storage';

export type PaymentModeId = 'CASH' | 'UPI' | 'ONLINE';

export interface PaymentMode {
  id: PaymentModeId;
  label: string;
  hint: string;
  icon: IconName;
  /** "now": paid online before a driver is found (Easebuzz). "after": paid after delivery. */
  when: 'now' | 'after';
}

const ONLINE_MODE: PaymentMode = {
  id: 'ONLINE',
  label: 'Pay now',
  hint: 'UPI, netbanking or wallet',
  icon: 'smartphone',
  when: 'now',
};

export const PAYMENT_MODES: readonly PaymentMode[] = [
  {
    id: 'CASH',
    label: 'Cash',
    hint: 'Pay the driver after delivery',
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
  ...(PREPAID_ONLINE_ENABLED ? [ONLINE_MODE] : []),
];

const LAST_PAYMENT_MODE_KEY = STORAGE_KEYS.LAST_PAYMENT_MODE;

export function loadLastPaymentMode(): PaymentMode {
  const id = kvStorage.getString(LAST_PAYMENT_MODE_KEY);
  return PAYMENT_MODES.find((mode) => mode.id === id) ?? PAYMENT_MODES[0];
}

export function saveLastPaymentMode(mode: PaymentMode): void {
  kvStorage.setString(LAST_PAYMENT_MODE_KEY, mode.id);
}

export function clearLastPaymentMode(): void {
  kvStorage.delete(LAST_PAYMENT_MODE_KEY);
}

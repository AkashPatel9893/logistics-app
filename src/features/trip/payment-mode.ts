import { type IconName } from '@/components/ui';
import { STORAGE_KEYS } from '@/constants/storage-keys';
import { kvStorage } from '@/services/storage';

export type PaymentModeId = 'CASH' | 'UPI';

export interface PaymentMode {
  id: PaymentModeId;
  label: string;
  hint: string;
  icon: IconName;
}

export const PAYMENT_MODES: readonly PaymentMode[] = [
  { id: 'CASH', label: 'Cash', hint: 'Pay the driver after delivery', icon: 'banknote' },
  { id: 'UPI', label: 'UPI', hint: "Scan the driver's QR after delivery", icon: 'iphone' },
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

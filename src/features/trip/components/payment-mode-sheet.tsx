import { useState } from 'react';

import { BookingSheet, SheetOption } from '@/components/feedback/booking-sheet';
import { AppView, Button, type IconName } from '@/components/ui';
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

export interface PaymentModeSheetProps {
  visible: boolean;
  value: PaymentMode;
  onConfirm: (mode: PaymentMode) => void;
  onClose: () => void;
}

export function PaymentModeSheet({ visible, value, onConfirm, onClose }: PaymentModeSheetProps) {
  const [picked, setPicked] = useState<PaymentMode>(value);

  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setPicked(value);
  }

  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      title="Payment mode"
      footer={
        <Button
          label="Confirm"
          className="h-14"
          onPress={() => {
            onConfirm(picked);
            onClose();
          }}
        />
      }
    >
      <AppView className="gap-2">
        {PAYMENT_MODES.map((mode) => (
          <SheetOption
            key={mode.id}
            label={mode.label}
            subtitle={mode.hint}
            icon={mode.icon}
            selected={picked.id === mode.id}
            onPress={() => setPicked(mode)}
          />
        ))}
      </AppView>
    </BookingSheet>
  );
}

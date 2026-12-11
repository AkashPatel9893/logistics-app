import { useState } from 'react';

import { BookingSheet } from '@/components/feedback/booking-sheet';
import { AppText, AppView, Button, CloseButton, Icon, TextField } from '@/components/ui';
import { isValidGstin, normalizeGstin } from '@/services/gstin-storage';
import { cn } from '@/utils/cn';

const GSTIN_LENGTH = 15;

export interface GstinSheetProps {
  visible: boolean;
  value: string | null;
  onSave: (gstin: string | null) => void;
  onClose: () => void;
}

/** Add or update a 15-character Indian GSTIN so tax invoices include Input Tax Credit details. */
export function GstinSheet({ visible, value, onSave, onClose }: GstinSheetProps) {
  const [input, setInput] = useState(value ?? '');
  const [touched, setTouched] = useState(false);

  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setInput(value ?? '');
      setTouched(false);
    }
  }

  const normalized = normalizeGstin(input);
  const valid = isValidGstin(normalized);
  const error =
    touched && normalized.length > 0 && !valid
      ? 'Enter a valid 15-character GSTIN (e.g. 29ABCDE1234F1Z5)'
      : undefined;

  const handleSave = () => {
    setTouched(true);
    if (!valid) return;
    onSave(normalized);
    onClose();
  };

  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      title={value ? 'Update GSTIN' : 'Add GSTIN'}
      subtitle="Claim Input Tax Credit on your trip invoices"
      footer={
        <AppView className="gap-2.5">
          <Button
            label={value ? 'Update GSTIN' : 'Save GSTIN'}
            variant="primary"
            size="lg"
            disabled={!valid}
            onPress={handleSave}
          />
          {value ? (
            <Button
              label="Remove GSTIN"
              variant="destructive-soft"
              size="md"
              onPress={() => {
                onSave(null);
                onClose();
              }}
            />
          ) : null}
        </AppView>
      }
    >
      <AppView row className="mb-1.5 items-center justify-between">
        <AppText className="text-label-sm font-bold text-foreground-emphasis">
          15-character GSTIN
        </AppText>
        <AppText
          className={cn(
            'text-label-xs font-semibold tabular-nums',
            valid ? 'text-success' : 'text-muted',
          )}
        >
          {normalized.length}/{GSTIN_LENGTH}
        </AppText>
      </AppView>

      <TextField
        variant="outlined"
        value={normalized}
        onChangeText={(text) => setInput(normalizeGstin(text))}
        onBlur={() => setTouched(true)}
        placeholder="29ABCDE1234F1Z5"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={GSTIN_LENGTH}
        error={error}
        highlighted={valid}
        inputClassName="tracking-wider"
        leading={<Icon name="receipt" size={18} tone={valid ? 'success' : 'muted'} />}
        trailing={
          normalized.length > 0 ? (
            <AppView row className="items-center gap-2">
              {valid ? <Icon name="circle-check" size={18} tone="success" /> : null}
              <CloseButton
                variant="clear"
                label="Clear GSTIN"
                onPress={() => {
                  setInput('');
                  setTouched(false);
                }}
              />
            </AppView>
          ) : null
        }
        accessibilityLabel="GST Number"
      />

      <AppView row className="mt-4 items-start gap-2.5 rounded-2xl bg-surface-muted px-3.5 py-3">
        <AppView className="mt-0.5 shrink-0">
          <Icon name="info" size={16} tone="muted" />
        </AppView>
        <AppText className="flex-1 text-paragraph-xs text-muted">
          Saved to your profile for future bookings. Please verify the number — tax invoices are
          generated using this GSTIN.
        </AppText>
      </AppView>
    </BookingSheet>
  );
}

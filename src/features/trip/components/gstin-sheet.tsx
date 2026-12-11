import { useState } from 'react';

import { BookingSheet } from '@/components/feedback/booking-sheet';
import { AppText, AppView, Button, TextField } from '@/components/ui';
import { isValidGstin, normalizeGstin } from '@/services/gstin-storage';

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
      title={value ? 'Update GST Number' : 'Add GST Number'}
      subtitle="Get invoices with GSTIN to claim Input Tax Credit"
      footer={
        <AppView className="gap-2.5">
          <Button label="Save GSTIN" variant="primary" disabled={!valid} onPress={handleSave} />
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
      <TextField
        variant="outlined"
        label="15-character GSTIN"
        value={normalized}
        onChangeText={(text) => setInput(normalizeGstin(text))}
        onBlur={() => setTouched(true)}
        placeholder="29ABCDE1234F1Z5"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={15}
        error={error}
        hint="Saved to your profile for future trips as well."
        accessibilityLabel="GST Number"
      />
      <AppText className="mt-3 text-paragraph-xs text-muted">
        Please double-check your GSTIN. Tax invoices will be generated using this number.
      </AppText>
    </BookingSheet>
  );
}

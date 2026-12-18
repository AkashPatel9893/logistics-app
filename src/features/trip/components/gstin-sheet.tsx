import { useState } from 'react';

import { BookingSheet } from '@/components/feedback/booking-sheet';
import { AppView, Button, TextField } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { GSTIN_LENGTH, isValidGstin, normalizeGstin } from '@/utils/gstin';

export interface GstinSheetProps {
  visible: boolean;
  value: string | null;
  onConfirm: (gstin: string | null) => void;
  onClose: () => void;
}

export function GstinSheet({ visible, value, onConfirm, onClose }: GstinSheetProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(value ?? '');
  const [error, setError] = useState<string | undefined>();

  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setDraft(value ?? '');
      setError(undefined);
    }
  }

  const handleSave = () => {
    const normalized = draft.trim().toUpperCase();
    if (!normalized) {
      onConfirm(null);
      onClose();
      return;
    }
    if (!isValidGstin(normalized)) {
      setError(t('gstin.invalidError'));
      return;
    }
    onConfirm(normalized);
    onClose();
  };

  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      title={t('gstin.title')}
      subtitle={t('gstin.sheetSubtitle')}
      footer={
        <AppView className="gap-2.5">
          <Button
            label={t('common.save')}
            disabled={!draft.trim() && !value}
            onPress={handleSave}
          />
          {value ? (
            <Button
              label={t('gstin.removeForBooking')}
              variant="ghost"
              onPress={() => {
                onConfirm(null);
                onClose();
              }}
            />
          ) : null}
        </AppView>
      }
    >
      <TextField
        variant="outlined"
        label={t('gstin.title')}
        value={draft}
        onChangeText={(text) => {
          setDraft(normalizeGstin(text));
          setError(undefined);
        }}
        placeholder={t('gstin.placeholder')}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={GSTIN_LENGTH}
        returnKeyType="done"
        onSubmitEditing={handleSave}
        error={error}
        hint={t('gstin.formatHint')}
      />
    </BookingSheet>
  );
}

import { useState } from 'react';

import { BookingSheet, SheetOption } from '@/components/feedback/booking-sheet';
import { AppText, AppView, Button, TextField } from '@/components/ui';
import type { PickedImage } from '@/services/native/image-picker';
import { Alert } from '@/services/native/native';
import type { Order } from '@/types/api-models';
import { getErrorMessage } from '@/utils/error';

import { useFileGoodsClaim, useUploadClaimPhoto } from '../hooks/use-order-actions';
import { ClaimPhotosField } from './claim-photos-field';

const MAX_CLAIMED_AMOUNT = 10_000_000;
const CLAIM_AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;

function sanitizeAmountInput(raw: string): string {
  const cleaned = raw.replace(/[^\d.]/g, '');
  const dotIndex = cleaned.indexOf('.');
  if (dotIndex === -1) return cleaned;
  const whole = cleaned.slice(0, dotIndex);
  const decimals = cleaned
    .slice(dotIndex + 1)
    .replace(/\./g, '')
    .slice(0, 2);
  return `${whole}.${decimals}`;
}

export function ClaimSheet({ order, onClose }: { order: Order | null; onClose: () => void }) {
  const file = useFileGoodsClaim();
  const upload = useUploadClaimPhoto();
  const [photos, setPhotos] = useState<PickedImage[]>([]);
  // Photos already sent, by local uri, so a retry after a failed claim doesn't upload them again.
  const [uploaded, setUploaded] = useState<Record<string, string>>({});
  const [type, setType] = useState<'DAMAGED' | 'LOST' | null>(null);
  const [details, setDetails] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string>();

  const orderId = order?.id ?? null;
  const [prevOrderId, setPrevOrderId] = useState<string | null>(orderId);
  if (orderId !== prevOrderId) {
    setPrevOrderId(orderId);
    setType(null);
    setDetails('');
    setAmount('');
    setPhotos([]);
    setUploaded({});
    setError(undefined);
  }

  const uploadPhotos = async (): Promise<string[]> => {
    const ids: string[] = [];
    const seen = new Set<string>();
    const done = { ...uploaded };
    for (const photo of photos) {
      done[photo.uri] ??= await upload.mutateAsync(photo);
      const id = done[photo.uri]!;
      if (!seen.has(id)) {
        seen.add(id);
        ids.push(id);
      }
      setUploaded({ ...done });
    }
    return ids;
  };

  const submit = async () => {
    if (!order || !type) return;
    const description = details.trim();
    if (description.length < 10) {
      setError('Tell us what happened in at least 10 characters.');
      return;
    }
    const trimmedAmount = amount.trim();
    let value: number | undefined;
    if (trimmedAmount) {
      if (!CLAIM_AMOUNT_PATTERN.test(trimmedAmount)) {
        setError('Enter a valid amount with up to 2 decimal places.');
        return;
      }
      value = Number(trimmedAmount);
      if (!Number.isFinite(value) || value <= 0) {
        setError('Enter the amount in rupees, or leave it empty.');
        return;
      }
      if (value > MAX_CLAIMED_AMOUNT) {
        setError('Claimed amount cannot exceed ₹1,00,00,000.');
        return;
      }
    }
    setError(undefined);
    let photoUploadIds: string[];
    try {
      photoUploadIds = await uploadPhotos();
    } catch (e) {
      setError(`A photo could not be uploaded. ${getErrorMessage(e)}`);
      return;
    }
    file.mutate(
      { orderId: order.id, type, description, claimedAmount: value, photoUploadIds },
      {
        onSuccess: (claim) => {
          onClose();
          Alert.alert('Claim filed', `Claim ${claim.number}. Our team will review it.`);
        },
        onError: (e) => setError(getErrorMessage(e)),
      },
    );
  };

  return (
    <BookingSheet
      visible={order !== null}
      onClose={onClose}
      size="full"
      title="Goods damaged or lost?"
      subtitle={order ? `Trip #${order.number}` : undefined}
      footer={
        <Button
          label="File claim"
          disabled={!type}
          loading={file.isPending || upload.isPending}
          onPress={() => void submit()}
        />
      }
    >
      <AppView className="gap-2">
        <SheetOption
          label="Goods were damaged"
          icon="shippingbox.fill"
          selected={type === 'DAMAGED'}
          onPress={() => setType('DAMAGED')}
        />
        <SheetOption
          label="Goods were lost"
          icon="questionmark.circle"
          selected={type === 'LOST'}
          onPress={() => setType('LOST')}
        />
      </AppView>
      <TextField
        className="mt-3"
        value={details}
        onChangeText={setDetails}
        placeholder="What happened? Which items?"
        multiline
        maxLength={2000}
        inputClassName="min-h-[96px]"
        textAlignVertical="top"
        accessibilityLabel="What happened"
      />
      <TextField
        className="mt-3"
        value={amount}
        onChangeText={(v) => setAmount(sanitizeAmountInput(v))}
        placeholder="Value of the goods in ₹ (optional)"
        keyboardType="decimal-pad"
        maxLength={11}
        accessibilityLabel="Value of the goods in rupees"
      />
      <ClaimPhotosField
        photos={photos}
        onChange={setPhotos}
        disabled={file.isPending || upload.isPending}
      />
      {error ? <AppText className="mt-2 text-label-sm text-error">{error}</AppText> : null}
    </BookingSheet>
  );
}

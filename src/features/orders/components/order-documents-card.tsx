import { useState } from 'react';

import { Skeleton } from '@/components/feedback';
import { BookingSheet, SheetOption } from '@/components/feedback/booking-sheet';
import { AppPressable, AppText, AppView, Button, Card, Icon, TextField } from '@/components/ui';
import {
  ImagePickerUnavailableError,
  ImagePickerValidationError,
  pickDocumentFile,
  pickImages,
  type PickedImage,
} from '@/services/native/image-picker';
import { Alert } from '@/services/native/native';
import type { Order } from '@/types/api-models';
import { getErrorMessage } from '@/utils/error';
import { formatShortDate } from '@/utils/format';

import {
  useOrderDocuments,
  useUploadOrderDocument,
  type CommercialDocumentType,
  type OrderCommercialDocument,
} from '../hooks/use-order-actions';
import { isTerminalOrder } from '../order-stage-labels';

const DOCUMENT_TYPE_OPTIONS: { value: CommercialDocumentType; label: string }[] = [
  { value: 'EWAY_BILL', label: 'e-Way Bill' },
  { value: 'COMMERCIAL_INVOICE', label: 'Commercial Invoice' },
  { value: 'DELIVERY_CHALLAN', label: 'Delivery Challan' },
  { value: 'GOODS_PHOTO', label: 'Goods Photo' },
  { value: 'OTHER', label: 'Other document' },
];

const DOCUMENT_TYPE_LABEL: Record<string, string> = {
  EWAY_BILL: 'e-Way Bill',
  COMMERCIAL_INVOICE: 'Commercial Invoice',
  GOODS_INVOICE: 'Goods Invoice',
  DELIVERY_CHALLAN: 'Delivery Challan',
  GOODS_PHOTO: 'Goods Photo',
  OTHER: 'Other document',
};

function formatFileSize(bytes: number): string | null {
  if (!Number.isFinite(bytes) || bytes <= 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DocumentRow({ doc, first }: { doc: OrderCommercialDocument; first: boolean }) {
  const size = formatFileSize(doc.sizeBytes);
  const meta = [doc.createdAt ? formatShortDate(doc.createdAt) : null, size]
    .filter(Boolean)
    .join(' · ');

  return (
    <AppView row className={`items-center py-2.5 ${first ? '' : 'border-t border-divider'}`}>
      <AppView center className="mr-3 size-9 shrink-0 rounded-xl bg-surface-muted">
        <Icon
          name={doc.contentType === 'application/pdf' ? 'doc.text.fill' : 'shippingbox.fill'}
          size={16}
          tone="foreground"
        />
      </AppView>
      <AppView className="flex-1 pr-2">
        <AppText numberOfLines={1} className="text-label-sm font-semibold text-foreground">
          {DOCUMENT_TYPE_LABEL[doc.documentType] ?? doc.documentType}
        </AppText>
        {doc.note ? (
          <AppText numberOfLines={2} className="mt-0.5 text-label-xs text-foreground-secondary">
            {doc.note}
          </AppText>
        ) : null}
        {meta ? <AppText className="mt-0.5 text-label-xs text-muted">{meta}</AppText> : null}
      </AppView>
    </AppView>
  );
}

function UploadDocumentSheet({
  visible,
  order,
  onClose,
}: {
  visible: boolean;
  order: Order;
  onClose: () => void;
}) {
  const upload = useUploadOrderDocument(order.id);
  const [docType, setDocType] = useState<CommercialDocumentType>('EWAY_BILL');
  const [pickedFile, setPickedFile] = useState<PickedImage | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string>();

  const resetAndClose = () => {
    setDocType('EWAY_BILL');
    setPickedFile(null);
    setNote('');
    setError(undefined);
    onClose();
  };

  const handlePickPhoto = async () => {
    setError(undefined);
    try {
      const photos = await pickImages(1);
      if (photos[0]) setPickedFile(photos[0]);
    } catch (e) {
      Alert.alert(
        'Could not add photo',
        e instanceof ImagePickerUnavailableError || e instanceof ImagePickerValidationError
          ? e.message
          : 'Please try again.',
      );
    }
  };

  const handlePickFile = async () => {
    setError(undefined);
    try {
      const file = await pickDocumentFile();
      if (file) setPickedFile(file);
    } catch (e) {
      Alert.alert(
        'Could not select file',
        e instanceof ImagePickerValidationError ? e.message : 'Please try again.',
      );
    }
  };

  const submit = () => {
    if (!pickedFile) {
      setError('Select a photo or PDF to attach.');
      return;
    }
    setError(undefined);
    upload.mutate(
      { documentType: docType, file: pickedFile, note: note.trim() || undefined },
      {
        onSuccess: () => resetAndClose(),
        onError: (e) => setError(getErrorMessage(e)),
      },
    );
  };

  return (
    <BookingSheet
      visible={visible}
      onClose={upload.isPending ? () => undefined : resetAndClose}
      size="full"
      title="Attach commercial document"
      subtitle={`Order #${order.number}`}
      footer={
        <Button
          label="Upload document"
          disabled={!pickedFile}
          loading={upload.isPending}
          onPress={submit}
        />
      }
    >
      <AppView className="gap-2">
        {DOCUMENT_TYPE_OPTIONS.map((option) => (
          <SheetOption
            key={option.value}
            label={option.label}
            icon="doc.text.fill"
            selected={docType === option.value}
            onPress={() => setDocType(option.value)}
          />
        ))}
      </AppView>

      <AppView className="mt-4">
        <AppText className="text-label-sm font-semibold text-foreground">
          File{' '}
          <AppText className="text-label-sm font-normal text-muted">
            (JPEG, PNG, or PDF · max 10 MB)
          </AppText>
        </AppText>
        {pickedFile ? (
          <AppView
            row
            className="mt-2 items-center justify-between rounded-2xl border border-divider bg-surface-muted px-3.5 py-3"
          >
            <AppView className="flex-1 pr-2">
              <AppText numberOfLines={1} className="text-label-sm font-medium text-foreground">
                {pickedFile.fileName}
              </AppText>
              <AppText className="mt-0.5 text-label-xs text-muted">
                {[
                  pickedFile.mimeType === 'application/pdf' ? 'PDF' : 'Image',
                  pickedFile.sizeBytes ? formatFileSize(pickedFile.sizeBytes) : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </AppText>
            </AppView>
            <AppPressable
              onPress={() => setPickedFile(null)}
              disabled={upload.isPending}
              accessibilityRole="button"
              accessibilityLabel="Remove selected file"
              className="rounded-lg px-2 py-1"
            >
              <AppText className="text-label-xs font-semibold text-danger">Remove</AppText>
            </AppPressable>
          </AppView>
        ) : (
          <AppView row className="mt-2 gap-2.5">
            <Button
              label="Choose photo"
              variant="secondary"
              size="md"
              className="flex-1"
              onPress={() => void handlePickPhoto()}
            />
            <Button
              label="Choose PDF"
              variant="secondary"
              size="md"
              className="flex-1"
              onPress={() => void handlePickFile()}
            />
          </AppView>
        )}
      </AppView>

      <TextField
        className="mt-4"
        value={note}
        onChangeText={setNote}
        placeholder="Reference number or note (optional)"
        maxLength={500}
        accessibilityLabel="Document note or reference number"
      />
      {error ? <AppText className="mt-2 text-label-sm text-error">{error}</AppText> : null}
    </BookingSheet>
  );
}

/**
 * Displays attached commercial goods documents (e-Way Bill, Commercial Invoice, Delivery Challan,
 * Goods Photo) and lets customers attach new documents while the order is open.
 */
export function OrderDocumentsCard({
  order,
  compact = false,
}: {
  order: Order;
  compact?: boolean;
}) {
  const canUpload = !isTerminalOrder(order.status);
  const docsQuery = useOrderDocuments(order.id, true);
  const [sheetOpen, setSheetOpen] = useState(false);

  const docs = docsQuery.data ?? [];
  if (!canUpload && !docsQuery.isPending && docs.length === 0 && !docsQuery.isError) {
    return null;
  }

  return (
    <>
      <Card
        variant={compact ? 'outline' : 'elevated'}
        className={
          compact ? 'mt-3 rounded-2xl border border-divider p-3.5' : 'mt-6 rounded-3xl p-4'
        }
      >
        <AppView row className="items-center justify-between gap-2">
          <AppView className="flex-1 pr-2">
            <AppText accessibilityRole="header" className="text-label-md font-bold text-foreground">
              Commercial documents
            </AppText>
            <AppText className="mt-0.5 text-label-xs text-muted">
              e-Way Bill, commercial invoice, challan, or goods photo
            </AppText>
          </AppView>
          {canUpload ? (
            <AppPressable
              onPress={() => setSheetOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Attach commercial document"
              className="shrink-0 flex-row items-center gap-1 rounded-full bg-brand-soft px-3 py-1.5 active:opacity-80"
            >
              <Icon name="plus" size={14} tone="brand-strong" />
              <AppText className="text-label-xs font-semibold text-brand-strong">Attach</AppText>
            </AppPressable>
          ) : null}
        </AppView>

        {docsQuery.isPending ? (
          <Skeleton className="mt-3 h-12 rounded-xl" />
        ) : docsQuery.isError ? (
          <AppPressable onPress={() => void docsQuery.refetch()} className="mt-2 py-2">
            <AppText className="text-label-xs text-muted">
              Could not load documents. Tap to retry.
            </AppText>
          </AppPressable>
        ) : docs.length > 0 ? (
          <AppView className="mt-2">
            {docs.map((doc, index) => (
              <DocumentRow key={doc.id} doc={doc} first={index === 0} />
            ))}
          </AppView>
        ) : (
          <AppText className="mt-2.5 text-label-xs text-muted">No documents attached yet.</AppText>
        )}
      </Card>

      {canUpload ? (
        <UploadDocumentSheet
          visible={sheetOpen}
          order={order}
          onClose={() => setSheetOpen(false)}
        />
      ) : null}
    </>
  );
}

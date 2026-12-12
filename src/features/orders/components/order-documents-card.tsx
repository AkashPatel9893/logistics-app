import { useState } from 'react';

import { Skeleton } from '@/components/feedback';
import { BookingSheet, SheetOption } from '@/components/feedback/booking-sheet';
import { AppPressable, AppText, AppView, Button, Card, Icon, TextField } from '@/components/ui';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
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

const DOCUMENT_TYPE_OPTIONS: { value: CommercialDocumentType; labelKey: TranslationKey }[] = [
  { value: 'EWAY_BILL', labelKey: 'order.docs.type.ewayBill' },
  { value: 'COMMERCIAL_INVOICE', labelKey: 'order.docs.type.commercialInvoice' },
  { value: 'DELIVERY_CHALLAN', labelKey: 'order.docs.type.deliveryChallan' },
  { value: 'GOODS_PHOTO', labelKey: 'order.docs.type.goodsPhoto' },
  { value: 'OTHER', labelKey: 'order.docs.type.other' },
];

const DOCUMENT_TYPE_LABEL_KEYS: Record<string, TranslationKey> = {
  EWAY_BILL: 'order.docs.type.ewayBill',
  COMMERCIAL_INVOICE: 'order.docs.type.commercialInvoice',
  GOODS_INVOICE: 'order.docs.type.goodsInvoice',
  DELIVERY_CHALLAN: 'order.docs.type.deliveryChallan',
  GOODS_PHOTO: 'order.docs.type.goodsPhoto',
  OTHER: 'order.docs.type.other',
};

function formatFileSize(bytes: number): string | null {
  if (!Number.isFinite(bytes) || bytes <= 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DocumentRow({ doc, first }: { doc: OrderCommercialDocument; first: boolean }) {
  const { t } = useTranslation();
  const size = formatFileSize(doc.sizeBytes);
  const meta = [doc.createdAt ? formatShortDate(doc.createdAt) : null, size]
    .filter(Boolean)
    .join(' · ');
  const labelKey = DOCUMENT_TYPE_LABEL_KEYS[doc.documentType];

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
          {labelKey ? t(labelKey) : doc.documentType}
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
  const { t } = useTranslation();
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
        t('order.docs.photoErrorTitle'),
        e instanceof ImagePickerUnavailableError || e instanceof ImagePickerValidationError
          ? e.message
          : t('common.pleaseTryAgain'),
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
        t('order.docs.fileErrorTitle'),
        e instanceof ImagePickerValidationError ? e.message : t('common.pleaseTryAgain'),
      );
    }
  };

  const submit = () => {
    if (!pickedFile) {
      setError(t('order.docs.selectFileError'));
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
      title={t('order.docs.attachSheetTitle')}
      subtitle={t('order.numberLabel', { number: order.number })}
      footer={
        <Button
          label={t('order.docs.uploadCta')}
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
            label={t(option.labelKey)}
            icon="doc.text.fill"
            selected={docType === option.value}
            onPress={() => setDocType(option.value)}
          />
        ))}
      </AppView>

      <AppView className="mt-4">
        <AppText className="text-label-sm font-semibold text-foreground">
          {t('order.docs.fileLabel')}{' '}
          <AppText className="text-label-sm font-normal text-muted">
            {t('order.docs.fileLimitHint')}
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
                  pickedFile.mimeType === 'application/pdf' ? 'PDF' : t('order.docs.image'),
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
              accessibilityLabel={t('common.remove')}
              className="rounded-lg px-2 py-1"
            >
              <AppText className="text-label-xs font-semibold text-danger">
                {t('common.remove')}
              </AppText>
            </AppPressable>
          </AppView>
        ) : (
          <AppView row className="mt-2 gap-2.5">
            <Button
              label={t('order.docs.choosePhoto')}
              variant="secondary"
              size="md"
              className="flex-1"
              onPress={() => void handlePickPhoto()}
            />
            <Button
              label={t('order.docs.choosePdf')}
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
        placeholder={t('order.docs.notePlaceholder')}
        maxLength={500}
        accessibilityLabel={t('order.docs.notePlaceholder')}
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
  const { t } = useTranslation();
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
              {t('order.docs.title')}
            </AppText>
            <AppText className="mt-0.5 text-label-xs text-muted">
              {t('order.docs.subtitle')}
            </AppText>
          </AppView>
          {canUpload ? (
            <AppPressable
              onPress={() => setSheetOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={t('order.docs.attachSheetTitle')}
              className="shrink-0 flex-row items-center gap-1 rounded-full bg-brand-soft px-3 py-1.5 active:opacity-80"
            >
              <Icon name="plus" size={14} tone="brand-strong" />
              <AppText className="text-label-xs font-semibold text-brand-strong">
                {t('order.docs.attach')}
              </AppText>
            </AppPressable>
          ) : null}
        </AppView>

        {docsQuery.isPending ? (
          <Skeleton className="mt-3 h-12 rounded-xl" />
        ) : docsQuery.isError ? (
          <AppPressable onPress={() => void docsQuery.refetch()} className="mt-2 py-2">
            <AppText className="text-label-xs text-muted">{t('order.docs.loadError')}</AppText>
          </AppPressable>
        ) : docs.length > 0 ? (
          <AppView className="mt-2">
            {docs.map((doc, index) => (
              <DocumentRow key={doc.id} doc={doc} first={index === 0} />
            ))}
          </AppView>
        ) : (
          <AppText className="mt-2.5 text-label-xs text-muted">{t('order.docs.empty')}</AppText>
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

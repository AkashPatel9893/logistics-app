import { useState } from 'react';

import { Skeleton } from '@/components/feedback';
import { AppImage } from '@/components/media';
import { AppPressable, AppText, AppView, Card, Icon } from '@/components/ui';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { openExternalUrl } from '@/services/native/native';
import type { GoodsClaim, Order } from '@/types/api-models';
import { formatFare, formatShortDate } from '@/utils/format';

import { useGoodsClaim, useUploadUrl } from '../hooks/use-order-actions';
import { ClaimSheet } from './claim-sheet';

const CLAIM_STATUS_KEYS: Record<string, TranslationKey> = {
  SUBMITTED: 'order.claim.statusSubmitted',
  APPROVED: 'order.claim.statusApproved',
  PARTIAL: 'order.claim.statusPartial',
  REJECTED: 'order.claim.statusRejected',
};

const REFUND_STATUS_KEYS: Record<string, TranslationKey> = {
  PROCESSING: 'order.claim.refundProcessing',
  COMPLETED: 'order.claim.refundCompleted',
  CANCELLED: 'order.claim.refundCancelled',
};

export function GoodsClaimCard({ order }: { order: Order }) {
  const { t } = useTranslation();
  const claimable = order.status === 'delivered' || order.status === 'delivery_failed';
  const claim = useGoodsClaim(order.id, claimable);
  const [open, setOpen] = useState(false);

  if (!claimable && !order.refund) return null;

  return (
    <>
      {order.refund ? <RefundRow refund={order.refund} /> : null}
      {!claimable ? null : claim.isPending ? (
        <Skeleton className="h-[72px] rounded-3xl" />
      ) : claim.isError ? (
        <AppPressable onPress={() => claim.refetch()} className="rounded-3xl bg-surface p-4">
          <AppText className="text-label-sm text-muted">{t('order.claim.loadError')}</AppText>
        </AppPressable>
      ) : claim.data ? (
        <ClaimStatus claim={claim.data} />
      ) : (
        <AppPressable
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`${t('order.claim.title')} ${t('order.claim.subtitle')}`}
        >
          <Card variant="elevated" className="flex-row items-center rounded-3xl p-3.5">
            <AppView className="mr-3 size-10 items-center justify-center rounded-xl bg-brand-soft">
              <Icon name="shippingbox.fill" size={18} tone="brand" />
            </AppView>
            <AppView className="flex-1 pr-2">
              <AppText className="text-label-md font-bold text-foreground">
                {t('order.claim.title')}
              </AppText>
              <AppText className="mt-0.5 text-label-xs text-muted">
                {t('order.claim.subtitle')}
              </AppText>
            </AppView>
            <Icon name="chevron.right" size={14} tone="icon-subtle" />
          </Card>
        </AppPressable>
      )}
      <ClaimSheet order={open ? order : null} onClose={() => setOpen(false)} />
    </>
  );
}

function RefundRow({ refund }: { refund: NonNullable<Order['refund']> }) {
  const { t } = useTranslation();
  const when = refund.completedAt ?? refund.initiatedAt;
  const statusKey = REFUND_STATUS_KEYS[refund.status] ?? 'order.claim.refundDefault';
  return (
    <Card variant="elevated" className="mb-3 flex-row items-center rounded-3xl p-4">
      <AppView className="flex-1 pr-3">
        <AppText className="text-label-md font-bold text-foreground">{t(statusKey)}</AppText>
        {when ? (
          <AppText className="mt-0.5 text-label-xs text-muted">{formatShortDate(when)}</AppText>
        ) : null}
      </AppView>
      <AppText className="shrink-0 text-label-md font-bold tabular-nums text-foreground">
        {formatFare(refund.amount)}
      </AppText>
    </Card>
  );
}

function ClaimPhotoThumb({ uploadId, index }: { uploadId: string; index: number }) {
  const { t } = useTranslation();
  const { data: url, isPending, refetch } = useUploadUrl(uploadId);
  const [retried, setRetried] = useState(false);
  const [failed, setFailed] = useState(false);

  if (isPending) {
    return <Skeleton className="size-16 rounded-xl" />;
  }
  if (!url) return null;

  return (
    <AppPressable
      onPress={() => openExternalUrl(url, t('order.claim.photoOpenError'))}
      accessibilityRole="button"
      accessibilityLabel={`${t('order.docs.image')} ${index + 1}`}
      className="size-16 items-center justify-center overflow-hidden rounded-xl border border-divider bg-surface-muted"
    >
      {failed ? (
        <Icon name="exclamationmark.bubble.fill" size={18} tone="muted" />
      ) : (
        <AppImage
          source={{ uri: url }}
          contentFit="cover"
          style={{ width: '100%', height: '100%' }}
          onError={() => {
            if (!retried) {
              setRetried(true);
              void refetch();
            } else {
              setFailed(true);
            }
          }}
        />
      )}
    </AppPressable>
  );
}

function ClaimStatus({ claim }: { claim: GoodsClaim }) {
  const { t } = useTranslation();
  const decided = claim.status === 'APPROVED' || claim.status === 'PARTIAL';
  const photoIds = claim.photoUploadIds ?? [];
  const statusKey = CLAIM_STATUS_KEYS[claim.status] ?? 'order.claim.statusSubmitted';

  return (
    <Card variant="elevated" className="rounded-3xl p-4">
      <AppText className="text-label-md font-bold text-foreground">
        {claim.type === 'LOST' ? t('order.claim.lostTitle') : t('order.claim.damagedTitle')}
      </AppText>
      <AppText className="mt-0.5 text-label-xs text-muted">
        {claim.number}
        {claim.createdAt ? ` · ${formatShortDate(claim.createdAt)}` : ''}
      </AppText>
      <AppText className="mt-2 text-label-sm text-foreground-secondary">
        {t(statusKey)}
        {decided && claim.decidedAmount != null
          ? t('order.claim.agreedAmount', { amount: formatFare(claim.decidedAmount) })
          : ''}
      </AppText>
      {claim.claimedAmount != null ? (
        <AppText className="mt-1.5 text-label-xs font-medium text-foreground">
          {t('order.claim.claimedAmount', { amount: formatFare(claim.claimedAmount) })}
        </AppText>
      ) : null}
      {claim.decidedAt ? (
        <AppText className="mt-1 text-label-xs text-muted">
          {t('order.claim.decidedOn', { date: formatShortDate(claim.decidedAt) })}
        </AppText>
      ) : null}
      {claim.description ? (
        <AppText className="mt-2 text-paragraph-sm text-muted">{claim.description}</AppText>
      ) : null}
      {photoIds.length > 0 ? (
        <AppView row className="mt-3 flex-wrap gap-2">
          {photoIds.map((uploadId, index) => (
            <ClaimPhotoThumb key={uploadId} uploadId={uploadId} index={index} />
          ))}
        </AppView>
      ) : null}
    </Card>
  );
}

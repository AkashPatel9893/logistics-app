import { useState } from 'react';

import { Skeleton } from '@/components/feedback';
import { AppImage } from '@/components/media';
import { AppPressable, AppText, AppView, Card, Icon } from '@/components/ui';
import { openExternalUrl } from '@/services/native/native';
import type { GoodsClaim, Order } from '@/types/api-models';
import { formatFare, formatShortDate } from '@/utils/format';

import { useGoodsClaim, useUploadUrl } from '../hooks/use-order-actions';
import { ClaimSheet } from './claim-sheet';

const CLAIM_STATUS: Record<string, string> = {
  SUBMITTED: 'We are checking your claim.',
  APPROVED: 'Claim approved.',
  PARTIAL: 'Claim partly approved.',
  REJECTED: 'Claim not approved.',
};

const REFUND_STATUS: Record<string, string> = {
  PROCESSING: 'Refund on the way',
  COMPLETED: 'Refunded',
  CANCELLED: 'Refund cancelled',
};

export function GoodsClaimCard({ order }: { order: Order }) {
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
          <AppText className="text-label-sm text-muted">
            Claim details could not be loaded. Tap to retry.
          </AppText>
        </AppPressable>
      ) : claim.data ? (
        <ClaimStatus claim={claim.data} />
      ) : (
        <AppPressable
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Goods damaged or lost? File a claim"
        >
          <Card variant="elevated" className="flex-row items-center rounded-3xl p-3.5">
            <AppView className="mr-3 size-10 items-center justify-center rounded-xl bg-brand-soft">
              <Icon name="shippingbox.fill" size={18} tone="brand" />
            </AppView>
            <AppView className="flex-1 pr-2">
              <AppText className="text-label-md font-bold text-foreground">
                Goods damaged or lost?
              </AppText>
              <AppText className="mt-0.5 text-label-xs text-muted">
                File a claim for this trip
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
  const when = refund.completedAt ?? refund.initiatedAt;
  return (
    <Card variant="elevated" className="mb-3 flex-row items-center rounded-3xl p-4">
      <AppView className="flex-1 pr-3">
        <AppText className="text-label-md font-bold text-foreground">
          {REFUND_STATUS[refund.status] ?? 'Refund'}
        </AppText>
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
  const { data: url, isPending } = useUploadUrl(uploadId);

  if (isPending) {
    return <Skeleton className="size-16 rounded-xl" />;
  }
  if (!url) return null;

  return (
    <AppPressable
      onPress={() => openExternalUrl(url, 'Could not open this photo.')}
      accessibilityRole="button"
      accessibilityLabel={`View claim photo ${index + 1}`}
      className="size-16 overflow-hidden rounded-xl border border-divider bg-surface-muted"
    >
      <AppImage
        source={{ uri: url }}
        contentFit="cover"
        style={{ width: '100%', height: '100%' }}
      />
    </AppPressable>
  );
}

function ClaimStatus({ claim }: { claim: GoodsClaim }) {
  const decided = claim.status === 'APPROVED' || claim.status === 'PARTIAL';
  const photoIds = claim.photoUploadIds ?? [];

  return (
    <Card variant="elevated" className="rounded-3xl p-4">
      <AppText className="text-label-md font-bold text-foreground">
        {claim.type === 'LOST' ? 'Lost goods claim' : 'Damaged goods claim'}
      </AppText>
      <AppText className="mt-0.5 text-label-xs text-muted">
        {claim.number}
        {claim.createdAt ? ` · ${formatShortDate(claim.createdAt)}` : ''}
      </AppText>
      <AppText className="mt-2 text-label-sm text-foreground-secondary">
        {CLAIM_STATUS[claim.status] ?? 'We are checking your claim.'}
        {decided && claim.decidedAmount != null
          ? ` Agreed amount ${formatFare(claim.decidedAmount)}. Our team will contact you about payment.`
          : ''}
      </AppText>
      {claim.claimedAmount != null ? (
        <AppText className="mt-1.5 text-label-xs font-medium text-foreground">
          Claimed amount: {formatFare(claim.claimedAmount)}
        </AppText>
      ) : null}
      {claim.decidedAt ? (
        <AppText className="mt-1 text-label-xs text-muted">
          Decided on {formatShortDate(claim.decidedAt)}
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

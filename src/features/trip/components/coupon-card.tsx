import { ActionPill, AppText, AppView, StatusTag } from '@/components/ui';
import type { Coupon } from '@/types/api-models';
import { cn } from '@/utils/cn';

function discountHeadline(coupon: Coupon): string {
  if (coupon.discountType === 'PERCENT' || coupon.discountType === 'PERCENTAGE') {
    const cap = coupon.maxDiscount ? `, up to ₹${coupon.maxDiscount}` : '';
    return `${coupon.discountValue}% off${cap}`;
  }
  return `₹${coupon.discountValue} off`;
}

export interface CouponCardProps {
  coupon: Coupon;
  isApplied: boolean;
  onApply: () => void;
  onRemove: () => void;
}

/**
 * One offer as a clean white card: the discount, its title and terms, the code chip aligned with
 * the Apply/Remove pill, and any eligibility conditions neatly below.
 */
export function CouponCard({ coupon, isApplied, onApply, onRemove }: CouponCardProps) {
  const conditions = [
    coupon.minFare ? `On trips above ₹${coupon.minFare}` : null,
    coupon.vehicleTypeCodes?.length ? 'Select vehicles only' : null,
    coupon.validUntil
      ? `Valid till ${new Date(coupon.validUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
      : null,
  ].filter(Boolean);
  const detail =
    coupon.description && coupon.description !== coupon.title ? coupon.description : null;

  return (
    <AppView
      className={cn(
        'rounded-3xl border bg-surface p-4 shadow-card-subtle',
        isApplied ? 'border-success' : 'border-border/60',
      )}
    >
      <AppView row className="items-start gap-3">
        <AppView className="flex-1">
          <AppText className="text-label-lg font-bold tracking-tight text-foreground">
            {discountHeadline(coupon)}
          </AppText>
          <AppText className="mt-0.5 text-label-sm text-foreground">{coupon.title}</AppText>
          {detail ? <AppText className="mt-0.5 text-label-sm text-muted">{detail}</AppText> : null}
        </AppView>
        {isApplied ? (
          <StatusTag label="Applied" tone="success" icon="checkmark.circle.fill" />
        ) : null}
      </AppView>

      <AppView row className="mt-3.5 items-center justify-between gap-3">
        <AppView className="rounded-lg bg-surface-muted px-2.5 py-1.5">
          <AppText className="text-label-sm font-bold tracking-wider text-foreground">
            {coupon.code}
          </AppText>
        </AppView>
        <ActionPill
          label={isApplied ? 'Remove' : 'Apply'}
          variant={isApplied ? 'muted' : 'inverse'}
          size="sm"
          onPress={isApplied ? onRemove : onApply}
          accessibilityLabel={
            isApplied ? `Remove coupon ${coupon.code}` : `Apply coupon ${coupon.code}`
          }
          className="min-h-10 px-4"
        />
      </AppView>

      {conditions.length > 0 ? (
        <AppText className="mt-2.5 text-label-xs text-subtle">{conditions.join(' · ')}</AppText>
      ) : null}
    </AppView>
  );
}

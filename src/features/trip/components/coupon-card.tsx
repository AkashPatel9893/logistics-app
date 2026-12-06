import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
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
 * One offer as a clean white card: the discount, its title and terms, the code in a chip, and an
 * "Apply" text button (or "Applied" with "Remove" once it's on the trip).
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
      <AppView row className="items-start">
        <AppView className="flex-1 pr-3">
          <AppText className="text-[18px] font-bold tracking-tight text-foreground">
            {discountHeadline(coupon)}
          </AppText>
          <AppText className="mt-0.5 text-[14px] text-foreground">{coupon.title}</AppText>
          {detail ? (
            <AppText className="mt-0.5 text-[14px] leading-[18px] text-muted">{detail}</AppText>
          ) : null}
        </AppView>
        {isApplied ? (
          <AppView row className="items-center gap-1 rounded-full bg-success/10 px-2.5 py-1">
            <Icon name="checkmark.circle.fill" size={14} tone="success" />
            <AppText className="text-[12px] font-semibold text-success">Applied</AppText>
          </AppView>
        ) : null}
      </AppView>

      <AppView row className="mt-3.5 items-center">
        <AppView className="flex-1 pr-3">
          <AppView className="self-start rounded-lg bg-surface-muted px-2.5 py-1">
            <AppText className="text-[14px] font-bold tracking-widest text-foreground">
              {coupon.code}
            </AppText>
          </AppView>
          {conditions.length > 0 ? (
            <AppText className="mt-2 text-[12px] text-subtle">{conditions.join(' · ')}</AppText>
          ) : null}
        </AppView>
        <AppPressable
          onPress={isApplied ? onRemove : onApply}
          accessibilityRole="button"
          accessibilityLabel={
            isApplied ? `Remove coupon ${coupon.code}` : `Apply coupon ${coupon.code}`
          }
          className={cn(
            'h-10 items-center justify-center rounded-full px-4',
            isApplied ? 'bg-surface-muted' : 'bg-inverse',
          )}
        >
          <AppText
            className={cn(
              'text-[14px] font-semibold',
              isApplied ? 'text-foreground' : 'text-inverse-foreground',
            )}
          >
            {isApplied ? 'Remove' : 'Apply'}
          </AppText>
        </AppPressable>
      </AppView>
    </AppView>
  );
}

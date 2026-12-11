import { THEME_PALETTE } from '@/theme';
import { Skeleton } from '@/components/feedback';
import {
  ActionPill,
  AppPressable,
  AppText,
  AppView,
  Button,
  Icon,
  IconBadge,
  StatusTag,
} from '@/components/ui';
import { PinGlyph } from '@/components/media';
import { VehicleImage } from '@/components/media/vehicle-image';
import { getErrorMessage } from '@/utils/error';
import { type CouponCheck, type RideQuote, type RideQuoteOption } from '@/types/api-models';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';
import { type TripDraft } from '@/store';

import { type GoodsType } from './goods-type-sheet';
import { formatLoadingAllowanceBanner, type LoadingAllowance } from '../booking-rules';
import { type PaymentMode } from '../payment-mode';

const CARD = 'rounded-3xl border border-border/60 bg-surface shadow-card-subtle';

/** A section heading above its card, like the other redesigned pages. */
export function ReviewSectionTitle({ children }: { children: string }) {
  return (
    <AppText
      accessibilityRole="header"
      className="mb-2.5 mt-6 px-1 text-label-lg font-bold text-foreground"
    >
      {children}
    </AppText>
  );
}

/** The vehicle, its ETA, and the route (pickup dot to drop square) with a link to the details. */
export function ReviewVehicleCard({
  selected,
  draft,
  loadingAllowance,
  onPressAddressDetails,
}: {
  selected: RideQuoteOption | null;
  draft: TripDraft;
  loadingAllowance?: LoadingAllowance | null;
  onPressAddressDetails: () => void;
}) {
  const stops = draft.midStops.length;
  return (
    <AppView className={cn(CARD, 'overflow-hidden')}>
      <AppView row className="items-center px-3.5 pb-3 pt-3.5">
        <AppView center className="mr-3 h-[60px] w-[80px]">
          <VehicleImage
            imageUrl={selected?.imageUrl}
            code={selected?.vehicleCode}
            style={{ width: 80, height: 58 }}
          />
        </AppView>
        <AppView className="flex-1 pr-2">
          <AppText numberOfLines={1} className="text-label-lg font-bold text-foreground">
            {selected?.name ?? 'Your vehicle'}
          </AppText>
          {selected?.description ? (
            <AppText numberOfLines={1} className="mt-0.5 text-label-sm text-muted">
              {selected.description}
            </AppText>
          ) : null}
          {selected?.etaMinutes != null ? (
            <AppText className="mt-0.5 text-label-sm font-semibold text-success">
              Arrives in {Math.max(1, selected.etaMinutes)} min
            </AppText>
          ) : null}
        </AppView>
      </AppView>

      {loadingAllowance ? (
        <AppView row className="mx-3.5 mb-3 items-center gap-2 rounded-2xl bg-brand-soft px-3 py-2">
          <Icon name="clock" size={14} tone="brand" />
          <AppText className="flex-1 text-label-xs font-semibold text-brand-strong">
            {formatLoadingAllowanceBanner(loadingAllowance)}
          </AppText>
        </AppView>
      ) : null}

      <AppView className="mx-3.5 border-t border-divider" />
      <AppView className="px-3.5 pt-3.5">
        <AppView className="flex-row items-stretch">
          <AppView accessible={false} className="mr-3 w-5 items-center">
            <AppView className="flex-1" />
            <PinGlyph kind="pickup" size={14} />
            <AppView className="mt-0.5 w-[2px] flex-1 bg-brand/50" />
          </AppView>
          <AppView className="flex-1 justify-center pb-1.5">
            <AppText numberOfLines={1} className="text-label-md font-semibold text-foreground">
              {draft.pickupLabel || 'Pickup'}
            </AppText>
          </AppView>
        </AppView>
        <AppView className="flex-row items-stretch">
          <AppView accessible={false} className="mr-3 w-5 items-center">
            <AppView className="mb-0.5 w-[2px] flex-1 bg-brand/50" />
            <PinGlyph kind="drop" size={14} />
            <AppView className="flex-1" />
          </AppView>
          <AppView row className="flex-1 items-center gap-2 pt-1.5">
            <AppText
              numberOfLines={1}
              className="shrink text-label-md font-semibold text-foreground"
            >
              {draft.dropLabel || 'Drop'}
            </AppText>
            {stops > 0 ? (
              <StatusTag label={`+${stops} ${stops === 1 ? 'stop' : 'stops'}`} tone="neutral" />
            ) : null}
          </AppView>
        </AppView>
      </AppView>
      <AppPressable
        onPress={onPressAddressDetails}
        accessibilityRole="button"
        accessibilityLabel="View address details"
        className="mt-3 flex-row items-center border-t border-divider px-3.5 py-3.5 active:bg-surface-muted"
      >
        <AppText className="flex-1 text-label-sm font-semibold text-foreground">
          View address details
        </AppText>
        <Icon name="chevron.right" size={15} tone="icon-subtle" />
      </AppPressable>
    </AppView>
  );
}

export function ReviewOffersCard({
  couponCode,
  coupon,
  onPressOffers,
  onRemoveCoupon,
}: {
  couponCode: string | null;
  coupon: CouponCheck | null;
  onPressOffers: () => void;
  onRemoveCoupon: () => void;
}) {
  return (
    <AppPressable
      onPress={onPressOffers}
      accessibilityRole="button"
      accessibilityLabel={couponCode ? `Coupon ${couponCode} applied. Change` : 'Apply coupon'}
      pressScale={0.98}
      className={cn(CARD, 'flex-row items-center p-3.5')}
    >
      <IconBadge
        name="percent"
        size="lg"
        shape="circle"
        iconSize={18}
        tone={couponCode ? 'success' : 'brand'}
        className={cn('mr-3.5', couponCode ? 'bg-success-soft' : 'bg-brand-soft')}
      />
      <AppView className="flex-1 pr-3">
        <AppText className="text-label-md font-bold text-foreground">
          {couponCode ? `${couponCode} applied` : 'Apply coupon'}
        </AppText>
        {couponCode && coupon ? (
          <AppText
            className={cn(
              'mt-0.5 text-label-sm',
              coupon.valid ? 'font-semibold text-success' : 'text-error',
            )}
          >
            {coupon.valid ? `You save ${formatFare(coupon.discount)}` : coupon.reason}
          </AppText>
        ) : !couponCode ? (
          <AppText className="mt-0.5 text-label-sm text-muted">See offers for this trip</AppText>
        ) : null}
      </AppView>
      {couponCode ? (
        <AppPressable
          onPress={onRemoveCoupon}
          accessibilityRole="button"
          accessibilityLabel={`Remove coupon ${couponCode}`}
          hitSlop={8}
        >
          <AppText className="text-label-sm font-bold text-muted">Remove</AppText>
        </AppPressable>
      ) : (
        <Icon name="chevron.right" size={15} tone="icon-subtle" />
      )}
    </AppPressable>
  );
}

export function ReviewFareCard({
  selected,
  quoteData,
  isError,
  error,
  onChooseAnother,
  onRetry,
}: {
  selected: RideQuoteOption | null;
  quoteData: RideQuote | undefined;
  isError: boolean;
  error: unknown;
  onChooseAnother: () => void;
  onRetry: () => void;
}) {
  // Only the total is shown (in the bottom bar); this card is just for the no-fare states.
  if (selected) return null;
  return (
    <AppView className={cn(CARD, 'p-4')}>
      {quoteData ? (
        <AppView className="items-center py-4">
          <AppText className="text-center text-label-sm text-muted">
            This vehicle is no longer available.
          </AppText>
          <Button label="Choose another" variant="ghost" size="sm" onPress={onChooseAnother} />
        </AppView>
      ) : isError ? (
        <AppView className="items-center py-4">
          <AppText className="text-center text-label-sm text-muted">
            {getErrorMessage(error)}
          </AppText>
          <Button label="Try again" variant="ghost" size="sm" onPress={onRetry} />
        </AppView>
      ) : (
        <AppView row className="mt-1 items-end justify-between">
          <Skeleton className="h-3.5 w-32 rounded-md" />
          <Skeleton className="h-7 w-20 rounded-lg" />
        </AppView>
      )}
    </AppView>
  );
}

export function ReviewGoodsCard({
  goods,
  required,
  restrictedItems,
  onPressGoods,
  onPressRestricted,
}: {
  goods: GoodsType | null;
  required: boolean;
  restrictedItems: readonly string[];
  onPressGoods: () => void;
  onPressRestricted: () => void;
}) {
  return (
    <AppView
      className={cn(
        'overflow-hidden',
        goods || !required ? CARD : 'rounded-3xl border-2 border-dashed border-brand/40 bg-surface',
      )}
    >
      <AppPressable
        onPress={onPressGoods}
        accessibilityRole="button"
        accessibilityLabel={goods ? `Goods: ${goods.label}. Change` : 'Choose goods type'}
        className="flex-row items-center p-3.5 active:bg-surface-muted"
      >
        <IconBadge
          name={goods?.icon ?? 'shippingbox.fill'}
          size="lg"
          shape="circle"
          tone="brand"
          iconSize={18}
          className="mr-3.5 bg-brand-soft"
        />
        <AppView className="flex-1 pr-3">
          <AppText className="text-label-md font-bold text-foreground">
            {goods?.label ?? 'Choose goods type'}
          </AppText>
          <AppText className="mt-0.5 text-label-sm text-muted">
            {goods ? '1 package' : required ? 'Needed for your first booking' : 'Optional'}
          </AppText>
        </AppView>
        <AppText className="text-label-sm font-semibold text-foreground">
          {goods ? 'Change' : 'Select'}
        </AppText>
      </AppPressable>
      {restrictedItems.length > 0 ? (
        <AppPressable
          onPress={onPressRestricted}
          accessibilityRole="button"
          accessibilityLabel={`Not allowed: ${restrictedItems.join(', ')}. See all`}
          className="flex-row items-center border-t border-divider px-3.5 py-3 active:bg-surface-muted"
        >
          <Icon name="exclamationmark.bubble.fill" size={16} color={THEME_PALETTE.warningAmber} />
          <AppText numberOfLines={1} className="ml-2.5 flex-1 pr-2 text-label-sm text-muted">
            <AppText className="text-label-sm font-semibold text-foreground">
              Restricted items
            </AppText>
            {` · ${restrictedItems.length} things we can't carry`}
          </AppText>
          <Icon name="chevron.right" size={14} tone="icon-subtle" />
        </AppPressable>
      ) : null}
    </AppView>
  );
}

/** "Read before Booking": the booking rules as a dotted list in a card with its heading inside. */
export function ReviewRulesCard({ rules }: { rules: readonly string[] }) {
  return (
    <AppView className={cn(CARD, 'px-4 pb-4 pt-3.5')}>
      <AppText accessibilityRole="header" className="mb-3 text-label-md font-bold text-foreground">
        Read before Booking
      </AppText>
      <AppView className="gap-2">
        {rules.map((rule) => (
          <AppView key={rule} row className="items-start">
            <AppText className="mr-2 text-label-sm text-subtle">•</AppText>
            <AppText className="flex-1 text-label-sm text-muted">{rule}</AppText>
          </AppView>
        ))}
      </AppView>
    </AppView>
  );
}

/** Porter-style GSTIN card on Review Booking for Input Tax Credit invoices. */
export function ReviewGstinCard({ gstin, onPress }: { gstin: string | null; onPress: () => void }) {
  return (
    <AppPressable
      onPress={onPress}
      pressScale={0.98}
      accessibilityRole="button"
      accessibilityLabel={gstin ? `GSTIN ${gstin}. Edit` : 'Have a GST Number? Add GSTIN'}
      className={cn(CARD, 'flex-row items-center p-3.5')}
    >
      <IconBadge
        name="receipt"
        size="lg"
        shape="circle"
        iconSize={18}
        tone={gstin ? 'success' : 'brand'}
        className={cn('mr-3.5', gstin ? 'bg-success-soft' : 'bg-brand-soft')}
      />
      <AppView className="flex-1 pr-2.5">
        <AppText className="text-label-md font-bold text-foreground">
          {gstin ? 'GSTIN added' : 'Have a GST Number?'}
        </AppText>
        <AppText className="mt-0.5 text-label-xs text-muted">
          {gstin
            ? `${gstin} · Added to your invoice`
            : 'Get invoices with GSTIN to claim Input Tax Credit'}
        </AppText>
      </AppView>
      <AppView
        className={cn(
          'shrink-0 rounded-xl border px-3 py-1.5',
          gstin ? 'border-border bg-surface-muted' : 'border-brand-border bg-brand-soft',
        )}
      >
        <AppText
          className={cn('text-label-xs font-bold', gstin ? 'text-foreground' : 'text-brand-strong')}
        >
          {gstin ? 'Edit' : 'Add GSTIN'}
        </AppText>
      </AppView>
    </AppPressable>
  );
}

/** The payment selector in the bottom bar: icon, "Cash" and a chevron, as one quiet pill. */
export function ReviewPaymentButton({ mode, onPress }: { mode: PaymentMode; onPress: () => void }) {
  return (
    <ActionPill
      label={mode.label}
      variant="muted"
      size="md"
      icon={mode.icon}
      iconTone="success"
      rightIcon="chevron.down"
      rightIconTone="muted"
      accessibilityLabel={`Payment mode: ${mode.label}, ${mode.hint}. Change`}
      onPress={onPress}
      className="pl-3 pr-3.5"
    />
  );
}

import { THEME_PALETTE } from '@/theme';
import {
  ActionPill,
  AppPressable,
  AppText,
  AppView,
  Icon,
  IconBadge,
  SplitLineText,
  StatusTag,
} from '@/components/ui';
import { PinGlyph } from '@/components/media';
import { VehicleImage } from '@/components/media/vehicle-image';
import { useTranslation } from '@/lib/i18n';
import { type CouponCheck, type RideQuoteOption, type VehicleType } from '@/types/api-models';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';
import { type TripDraft } from '@/store';

import { type GoodsType } from './goods-type-sheet';
import { type PaymentMode } from '../payment-mode';

const CARD = 'rounded-3xl border border-border/60 bg-surface shadow-card-subtle';

function formatCargoSize(size: VehicleType['cargoSizeCm']): string | null {
  if (!size) return null;
  return `${size.length}×${size.width}×${size.height} cm`;
}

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
  cargoSizeCm,
  draft,
  onPressAddressDetails,
}: {
  selected: RideQuoteOption | null;
  cargoSizeCm?: VehicleType['cargoSizeCm'];
  draft: TripDraft;
  onPressAddressDetails: () => void;
}) {
  const stops = draft.midStops.length;
  const cargoLabel = formatCargoSize(cargoSizeCm ?? null);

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
          {selected?.description || cargoLabel ? (
            <SplitLineText
              parts={[selected?.description || null, cargoLabel]}
              className="text-label-sm text-muted"
              containerClassName="mt-0.5"
            />
          ) : null}
          {selected?.etaMinutes != null ? (
            <AppText className="mt-0.5 text-label-sm font-semibold text-success">
              Arrives in {Math.max(1, selected.etaMinutes)} min
            </AppText>
          ) : null}
        </AppView>
      </AppView>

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
  const isApplied = Boolean(couponCode && coupon?.valid);
  const isRejected = Boolean(couponCode && coupon && !coupon.valid);
  const isChecking = Boolean(couponCode && !coupon);

  const title = isApplied
    ? `${couponCode} applied`
    : isRejected
      ? `${couponCode} not applied`
      : isChecking
        ? `Checking ${couponCode}…`
        : 'Apply coupon';

  const accessibilityLabel = isApplied
    ? `Coupon ${couponCode} applied. Change`
    : isRejected
      ? `Coupon ${couponCode} not applied. ${coupon?.valid === false ? coupon.reason : ''} Change`
      : isChecking
        ? `Checking coupon ${couponCode}`
        : 'Apply coupon';

  return (
    <AppPressable
      onPress={onPressOffers}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      pressScale={0.98}
      className={cn(CARD, 'flex-row items-center p-3.5', isRejected && 'border-danger-border')}
    >
      <IconBadge
        name={isRejected ? 'exclamationmark.bubble.fill' : 'percent'}
        size="lg"
        shape="circle"
        iconSize={18}
        tone={isApplied ? 'success' : isRejected ? 'danger' : 'brand'}
        className={cn(
          'mr-3.5',
          isApplied ? 'bg-success-soft' : isRejected ? 'bg-danger-soft' : 'bg-brand-soft',
        )}
      />
      <AppView className="flex-1 pr-3">
        <AppText
          className={cn('text-label-md font-bold', isRejected ? 'text-danger' : 'text-foreground')}
        >
          {title}
        </AppText>
        {isApplied && coupon?.valid ? (
          <AppText className="mt-0.5 text-label-sm font-semibold text-success">
            You save {formatFare(coupon.discount)}
          </AppText>
        ) : isRejected && coupon && !coupon.valid ? (
          <AppText className="mt-0.5 text-label-sm font-medium text-error">{coupon.reason}</AppText>
        ) : isChecking ? (
          <AppText className="mt-0.5 text-label-sm text-muted">Checking offer eligibility…</AppText>
        ) : (
          <AppText className="mt-0.5 text-label-sm text-muted">See offers for this trip</AppText>
        )}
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

export function ReviewGoodsCard({
  goods,
  restrictedItems,
  onPressGoods,
  onPressRestricted,
}: {
  goods: GoodsType | null;
  restrictedItems: readonly string[];
  onPressGoods: () => void;
  onPressRestricted: () => void;
}) {
  const { t } = useTranslation();
  return (
    <AppView
      className={cn(
        'overflow-hidden',
        goods ? CARD : 'rounded-3xl border-2 border-dashed border-brand/40 bg-surface',
      )}
    >
      <AppPressable
        onPress={onPressGoods}
        accessibilityRole="button"
        accessibilityLabel={goods ? t(goods.labelKey) : t('review.chooseGoods')}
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
            {goods ? t(goods.labelKey) : t('review.chooseGoods')}
          </AppText>
          <AppText className="mt-0.5 text-label-sm text-muted">
            {goods ? '1 package' : t('review.requiredToBook')}
          </AppText>
        </AppView>
        <AppText className="text-label-sm font-semibold text-foreground">
          {goods ? t('common.change') : t('common.select')}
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
  const { t } = useTranslation();
  return (
    <AppView className={cn(CARD, 'px-4 pb-4 pt-3.5')}>
      <AppText accessibilityRole="header" className="mb-3 text-label-md font-bold text-foreground">
        {t('review.readBeforeBooking')}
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

/** Interactive GSTIN card on Review Booking: shows saved/selected GSTIN or lets the customer add one. */
export function ReviewGstinCard({ gstin, onPress }: { gstin: string | null; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <AppPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        gstin
          ? `${t('gstin.title')}: ${gstin}. ${t('common.change')}`
          : `${t('gstin.title')}. ${t('gstin.reviewHint')}`
      }
      pressScale={0.98}
      className={cn(CARD, 'flex-row items-center p-3.5 active:bg-surface-muted')}
    >
      <IconBadge
        name="receipt"
        size="lg"
        shape="circle"
        iconSize={18}
        tone="brand"
        className="mr-3.5 bg-brand-soft"
      />
      <AppView className="flex-1 pr-2.5">
        <AppText className="text-label-md font-bold text-foreground">{t('gstin.title')}</AppText>
        <AppText
          className={cn(
            'mt-0.5 text-label-sm',
            gstin ? 'font-semibold tabular-nums text-foreground' : 'text-muted',
          )}
        >
          {gstin ?? t('gstin.reviewHint')}
        </AppText>
      </AppView>
      <AppText className="text-label-sm font-semibold text-foreground">
        {gstin ? t('common.change') : t('common.add')}
      </AppText>
    </AppPressable>
  );
}

/** The payment selector in the bottom bar: icon, "Cash" and a chevron, as one quiet pill. */
export function ReviewPaymentButton({
  mode,
  onPress,
}: {
  mode: Pick<PaymentMode, 'label' | 'hint' | 'icon'>;
  onPress: () => void;
}) {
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

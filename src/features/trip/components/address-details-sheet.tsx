import { BookingSheet } from '@/components/feedback/booking-sheet';
import { AppText, AppView, Button, SplitLineText } from '@/components/ui';
import { VehicleImage } from '@/components/media/vehicle-image';
import { useTranslation } from '@/lib/i18n';
import type { RideQuoteOption, VehicleType } from '@/types/api-models';
import { cn } from '@/utils/cn';
import type { StopDetails, TripDraft } from '@/store';

import { placeLine } from '@/utils/place-line';
import { StopBadge } from './stop-badge';

type StopKind = 'pickup' | 'stop' | 'drop';

function formatCargoSize(size: VehicleType['cargoSizeCm']): string | null {
  if (!size) return null;
  return `${size.length}×${size.width}×${size.height} cm`;
}

function StopRow({
  kind,
  number,
  contact,
  place,
  isLast,
}: {
  kind: StopKind;
  number?: number;
  contact: { name: string; phone: string } | null;
  place: string;
  isLast: boolean;
}) {
  const { t } = useTranslation();
  return (
    <AppView className="flex-row items-stretch">
      <AppView className="mr-3 items-center">
        <StopBadge kind={kind} number={number} />
        {isLast ? null : <AppView className="my-1 w-0.5 flex-1 rounded-full bg-border" />}
      </AppView>
      <AppView className={cn('flex-1', isLast ? 'pb-0.5' : 'pb-4')}>
        <AppText className="text-label-xs font-bold uppercase tracking-wider text-muted">
          {kind === 'pickup'
            ? t('home.pickup')
            : kind === 'drop'
              ? t('place.drop')
              : t('place.stopN', { n: number ?? 1 })}
        </AppText>
        {contact ? (
          <SplitLineText
            parts={[contact.name, contact.phone]}
            className="text-label-sm font-bold text-foreground"
            containerClassName="mt-0.5"
          />
        ) : null}
        <AppText className="mt-0.5 text-label-sm text-muted">{place}</AppText>
      </AppView>
    </AppView>
  );
}

const toContact = (details: StopDetails | null) =>
  details ? { name: details.contactName, phone: details.contactPhone } : null;

export interface AddressDetailsSheetProps {
  visible: boolean;
  onClose: () => void;
  draft: TripDraft;
  option: RideQuoteOption | null;
  cargoSizeCm?: VehicleType['cargoSizeCm'];
  fallbackSender: { name: string; phone: string } | null;
}

export function AddressDetailsSheet({
  visible,
  onClose,
  draft,
  option,
  cargoSizeCm,
  fallbackSender,
}: AddressDetailsSheetProps) {
  const { t } = useTranslation();
  const cargoLabel = formatCargoSize(cargoSizeCm ?? null);
  const rows: {
    kind: StopKind;
    number?: number;
    contact: ReturnType<typeof toContact>;
    place: string;
  }[] = [
    {
      kind: 'pickup',
      contact: toContact(draft.pickupDetails) ?? fallbackSender,
      place: placeLine(draft.pickupLabel, draft.pickupAddress),
    },
    ...draft.midStops.map((stop, index) => ({
      kind: 'stop' as const,
      number: index + 1,
      contact: toContact(stop.details),
      place: placeLine(stop.label, stop.address),
    })),
    {
      kind: 'drop',
      contact: toContact(draft.dropDetails),
      place: placeLine(draft.dropLabel, draft.dropAddress),
    },
  ];

  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      title={t('trip.addressDetails')}
      footer={<Button label={t('common.ok')} onPress={onClose} />}
    >
      {option ? (
        <AppView row className="mb-4 items-center">
          <AppView center className="mr-3 h-[60px] w-[72px]">
            <VehicleImage
              imageUrl={option.imageUrl}
              code={option.vehicleCode}
              style={{ width: 64, height: 50 }}
            />
          </AppView>
          <AppView className="flex-1 pr-3">
            <AppText className="text-label-lg font-bold text-foreground">{option.name}</AppText>
            {option.description || cargoLabel ? (
              <SplitLineText
                parts={[option.description || null, cargoLabel]}
                className="text-label-xs text-muted"
                containerClassName="mt-0.5"
              />
            ) : null}
          </AppView>
          {option.etaMinutes !== null ? (
            <AppView center className="shrink-0 rounded-2xl bg-surface-muted px-3 py-1.5">
              <AppText className="text-label-lg font-bold tabular-nums text-foreground">
                {option.etaMinutes}
              </AppText>
              <AppText className="text-label-xs font-semibold text-muted">
                {t('trip.minsShort')}
              </AppText>
            </AppView>
          ) : null}
        </AppView>
      ) : null}
      <AppView className="rounded-3xl bg-surface-muted p-4">
        {rows.map((row, index) => (
          <StopRow key={`${row.kind}:${index}`} {...row} isLast={index === rows.length - 1} />
        ))}
      </AppView>
    </BookingSheet>
  );
}

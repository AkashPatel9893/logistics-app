import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import type { TripDraft } from '@/store';
import { placeLine } from '@/utils/place-line';

import { StopBadge } from './stop-badge';

export interface TripLocationsCardProps {
  draft: TripDraft;
  fallbackSender: { name: string; phone: string } | null;
  onPickupPress: () => void;
  onDropPress: () => void;
  onSwap: () => void;
  onAddStop?: () => void;
  onEditLocations: () => void;
}

export function TripLocationsCard({
  draft,
  fallbackSender,
  onPickupPress,
  onDropPress,
  onSwap,
  onAddStop,
  onEditLocations,
}: TripLocationsCardProps) {
  const sender = draft.pickupDetails
    ? { name: draft.pickupDetails.contactName, phone: draft.pickupDetails.contactPhone }
    : fallbackSender;
  const receiver = draft.dropDetails
    ? { name: draft.dropDetails.contactName, phone: draft.dropDetails.contactPhone }
    : null;
  const stopCount = draft.midStops.length;
  const stopNames = draft.midStops
    .map((stop) => stop.label)
    .filter(Boolean)
    .join(' → ');

  return (
    <AppView className="mx-4 rounded-[22px] bg-surface px-3.5 py-3 shadow-card">
      <AppView row className="items-center">
        <AppView className="flex-1">
          <LocationRow
            kind="pickup"
            eyebrow="From"
            contact={sender}
            place={placeLine(draft.pickupLabel, draft.pickupAddress)}
            onPress={onPickupPress}
          />

          <AppView row className="my-1.5 items-center pl-10">
            {stopCount > 0 ? (
              <AppPressable
                onPress={onEditLocations}
                accessibilityRole="button"
                accessibilityLabel={`${stopCount} ${stopCount === 1 ? 'stop' : 'stops'} on the way: ${stopNames}. Tap to edit.`}
                className="flex-1 flex-row items-center rounded-full bg-brand-soft px-2.5 py-1"
              >
                <AppText className="text-[10px] font-bold uppercase tracking-wide text-brand-strong">
                  {stopCount} {stopCount === 1 ? 'stop' : 'stops'}
                </AppText>
                <AppText
                  numberOfLines={1}
                  className="ml-1.5 flex-1 text-[11.5px] font-medium text-muted"
                >
                  {stopNames}
                </AppText>
              </AppPressable>
            ) : (
              <AppView className="h-[1px] flex-1 bg-divider" />
            )}
          </AppView>

          <LocationRow
            kind="drop"
            eyebrow="To"
            contact={receiver}
            place={placeLine(draft.dropLabel, draft.dropAddress)}
            onPress={onDropPress}
          />
        </AppView>

        <AppPressable
          onPress={onSwap}
          hitSlop={8}
          pressScale={0.94}
          accessibilityRole="button"
          accessibilityLabel="Swap pickup and drop"
          className="ml-2.5 size-9 items-center justify-center rounded-full border border-border bg-surface-muted"
        >
          <Icon name="arrow.up.arrow.down" size={15} tone="foreground" />
        </AppPressable>
      </AppView>

      <AppView row className="mt-3 gap-2">
        {onAddStop ? (
          <AppPressable
            onPress={onAddStop}
            pressScale={0.98}
            accessibilityRole="button"
            accessibilityLabel="Add stop"
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl bg-brand-soft py-2"
          >
            <Icon name="plus.circle.fill" size={15} tone="brand" />
            <AppText className="text-[12.5px] font-bold text-brand-strong">Add stop</AppText>
          </AppPressable>
        ) : null}
        <AppPressable
          onPress={onEditLocations}
          pressScale={0.98}
          accessibilityRole="button"
          accessibilityLabel="Edit locations"
          className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl bg-surface-muted py-2"
        >
          <Icon name="pencil" size={13} tone="foreground" />
          <AppText className="text-[12.5px] font-bold text-foreground">Edit locations</AppText>
        </AppPressable>
      </AppView>
    </AppView>
  );
}

function LocationRow({
  kind,
  eyebrow,
  contact,
  place,
  onPress,
}: {
  kind: 'pickup' | 'drop';
  eyebrow: string;
  contact: { name: string; phone: string } | null;
  place: string;
  onPress: () => void;
}) {
  const who = contact ? [contact.name, contact.phone].filter(Boolean).join(' · ') : '';
  const role = kind === 'pickup' ? 'Pickup' : 'Drop';
  return (
    <AppPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${role}: ${[who, place].filter(Boolean).join(', ')}. Tap to change.`}
      className="flex-row items-center py-0.5"
    >
      <StopBadge kind={kind} className="mr-3" />
      <AppView className="flex-1">
        <AppText className="text-[10px] font-bold uppercase tracking-wider text-muted">
          {eyebrow}
        </AppText>
        <AppText
          numberOfLines={1}
          className={
            place ? 'text-[14px] font-bold text-foreground' : 'text-[14px] font-semibold text-muted'
          }
        >
          {place || (kind === 'pickup' ? 'Select pickup location' : 'Where to drop?')}
        </AppText>
        {who ? (
          <AppText numberOfLines={1} className="mt-0.5 text-[12px] text-muted">
            {who}
          </AppText>
        ) : null}
      </AppView>
    </AppPressable>
  );
}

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
    <AppView className="mx-4 gap-2">
      {/* From and To are separate sections, so each address and its contact reads on its own. */}
      <AppView className="rounded-[22px] bg-surface px-3.5 pb-2 pt-3 shadow-card">
        <SectionLabel text="From" />
        <LocationRow
          kind="pickup"
          contact={sender}
          place={placeLine(draft.pickupLabel, draft.pickupAddress)}
          onPress={onPickupPress}
        />
      </AppView>

      <AppView row className="items-center justify-center">
        {stopCount > 0 ? (
          <AppPressable
            onPress={onEditLocations}
            accessibilityRole="button"
            accessibilityLabel={`${stopCount} ${stopCount === 1 ? 'stop' : 'stops'} on the way: ${stopNames}. Tap to edit.`}
            className="mr-2 flex-1 flex-row items-center rounded-full bg-brand-soft px-3 py-1.5"
          >
            <AppText className="text-[10.5px] font-bold uppercase tracking-wide text-brand-strong">
              {stopCount} {stopCount === 1 ? 'stop' : 'stops'}
            </AppText>
            <AppText numberOfLines={1} className="ml-2 flex-1 text-[12px] font-medium text-muted">
              {stopNames}
            </AppText>
          </AppPressable>
        ) : null}
        <AppPressable
          onPress={onSwap}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Swap pickup and drop"
          className="size-9 items-center justify-center rounded-full border border-border bg-surface"
        >
          <Icon name="arrow.up.arrow.down" size={15} tone="foreground" />
        </AppPressable>
      </AppView>

      <AppView className="rounded-[22px] bg-surface px-3.5 pb-2 pt-3 shadow-card">
        <SectionLabel text="To" />
        <LocationRow
          kind="drop"
          contact={receiver}
          place={placeLine(draft.dropLabel, draft.dropAddress)}
          onPress={onDropPress}
        />
        <AppView row className="mb-1 mt-2 gap-2">
          {onAddStop ? (
            <AppPressable
              onPress={onAddStop}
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
            accessibilityRole="button"
            accessibilityLabel="Edit locations"
            className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl bg-surface-muted py-2"
          >
            <Icon name="pencil" size={13} tone="foreground" />
            <AppText className="text-[12.5px] font-bold text-foreground">Edit locations</AppText>
          </AppPressable>
        </AppView>
      </AppView>
    </AppView>
  );
}

function SectionLabel({ text }: { text: string }) {
  return (
    <AppText className="mb-1 text-[11px] font-bold uppercase tracking-wider text-muted">
      {text}
    </AppText>
  );
}

function LocationRow({
  kind,
  contact,
  place,
  onPress,
}: {
  kind: 'pickup' | 'drop';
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
      className="flex-row items-center py-1"
    >
      <StopBadge kind={kind} className="mr-3" />
      <AppView className="flex-1">
        <AppText
          numberOfLines={1}
          className={
            place ? 'text-[14px] font-bold text-foreground' : 'text-[14px] font-semibold text-muted'
          }
        >
          {place || (kind === 'pickup' ? 'Select pickup location' : 'Where to drop?')}
        </AppText>
        {who ? (
          <AppText numberOfLines={1} className="mt-0.5 text-[12.5px] text-muted">
            {who}
          </AppText>
        ) : null}
      </AppView>
    </AppPressable>
  );
}

import { PinGlyph } from '@/components/media';
import { ActionPill, AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';

export interface RouteSummaryStop {
  /** Place name the customer picked ("Kushal home"), may be empty. */
  label: string;
  address: string;
  contactName?: string;
  contactPhone?: string;
}

export interface RouteSummaryCardProps {
  /** The screen's back arrow, at the card's left so the top of the map is one card. */
  onBack: () => void;
  pickup: RouteSummaryStop;
  drop: RouteSummaryStop;
  /** Stops between pickup and drop. */
  stopCount: number;
  onSwap?: () => void;
  onEditLocations: () => void;
  /** Absent when no more stops can be added. */
  onAddStop?: () => void;
}

function StopLine({ kind, stop }: { kind: 'pickup' | 'drop'; stop: RouteSummaryStop }) {
  const { t } = useTranslation();
  const contact = [stop.contactName?.trim(), stop.contactPhone?.trim()].filter(Boolean).join(' · ');
  const label = stop.label.trim();
  const address = stop.address.trim();
  const main =
    label || address || (kind === 'pickup' ? t('trip.choosePickup') : t('trip.chooseDrop'));
  const caption = [kind === 'pickup' ? t('home.pickup') : t('place.drop'), contact]
    .filter(Boolean)
    .join(' · ');

  return (
    <AppView className="flex-row items-stretch">
      <AppView accessible={false} className="w-5 items-center">
        {kind === 'drop' ? (
          <AppView className="w-0 flex-1 border-l border-dashed border-border-strong" />
        ) : (
          <AppView className="flex-1" />
        )}
        <PinGlyph kind={kind} size={14} />
        {kind === 'pickup' ? (
          <AppView className="w-0 flex-1 border-l border-dashed border-border-strong" />
        ) : (
          <AppView className="flex-1" />
        )}
      </AppView>
      <AppView className="ml-2.5 flex-1 py-0.5">
        <AppText numberOfLines={1} className="text-label-xs text-muted">
          {caption}
        </AppText>
        <AppText numberOfLines={1} className="mt-0.5 text-label-md font-semibold text-foreground">
          {main}
        </AppText>
      </AppView>
    </AppView>
  );
}

/**
 * The route at the top of the map, kept short so the map stays big: back arrow, then each stop
 * as a "Pickup · contact" caption over the place in bold, joined by a dashed line. The small
 * pills on that line add a stop or edit the locations (tapping a stop edits too), and the round
 * button on the right swaps pickup and drop.
 */
export function RouteSummaryCard({
  onBack,
  pickup,
  drop,
  stopCount,
  onSwap,
  onEditLocations,
  onAddStop,
}: RouteSummaryCardProps) {
  const { t } = useTranslation();
  const stopsText =
    stopCount > 0
      ? stopCount === 1
        ? t('trip.stopCountOne')
        : t('trip.stopCountMany', { count: stopCount })
      : null;
  return (
    <AppView
      row
      className="items-center rounded-2xl border border-border/60 bg-surface px-1.5 py-2.5 shadow-search"
    >
      <AppPressable
        onPress={onBack}
        pressScale={0.92}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={t('common.goBack')}
        className="mr-1 size-10 shrink-0 items-center justify-center rounded-full active:bg-surface-muted"
      >
        <AppView className="-ml-0.5">
          <Icon name="chevron.left" size={20} tone="foreground" />
        </AppView>
      </AppPressable>

      <AppView className="flex-1">
        <AppPressable
          onPress={onEditLocations}
          pressScale={0.99}
          accessibilityRole="button"
          accessibilityLabel={`${t('home.pickup')} ${pickup.label || pickup.address}. ${t('trip.editLocationsTitle')}`}
        >
          <StopLine kind="pickup" stop={pickup} />
        </AppPressable>

        {/* The dashed line joining the pins, with the stop count and the add / edit pills. */}
        <AppView className="min-h-9 flex-row items-stretch">
          <AppView className="w-5 items-center">
            <AppView className="w-0 flex-1 border-l border-dashed border-border-strong" />
          </AppView>
          <AppView row className="ml-2.5 flex-1 flex-wrap items-center gap-1.5 py-1">
            {stopsText ? (
              <AppText className="mr-0.5 text-label-xs font-semibold text-muted">
                +{stopsText}
              </AppText>
            ) : null}
            {onAddStop ? (
              <ActionPill
                label={t('trip.addStop')}
                icon="plus"
                variant="muted"
                size="xs"
                onPress={onAddStop}
                accessibilityLabel={t('trip.addStop')}
              />
            ) : null}
            <ActionPill
              label={t('common.edit')}
              icon="pencil"
              variant="muted"
              size="xs"
              onPress={onEditLocations}
              accessibilityLabel={t('trip.editLocationsTitle')}
            />
          </AppView>
        </AppView>

        <AppPressable
          onPress={onEditLocations}
          pressScale={0.99}
          accessibilityRole="button"
          accessibilityLabel={`${t('place.drop')} ${drop.label || drop.address}. ${t('trip.editLocationsTitle')}`}
        >
          <StopLine kind="drop" stop={drop} />
        </AppPressable>
      </AppView>

      {onSwap ? (
        <AppPressable
          onPress={onSwap}
          pressScale={0.92}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`${t('home.pickup')} / ${t('place.drop')}`}
          className="ml-2 size-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-muted active:bg-border"
        >
          <Icon name="arrow.up.arrow.down" size={16} tone="foreground" />
        </AppPressable>
      ) : null}
    </AppView>
  );
}

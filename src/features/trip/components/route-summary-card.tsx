import { PinGlyph } from '@/components/media';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';

// Android adds font padding above the letters, which sat the text lower than its pin.
const LINE_STYLE = { includeFontPadding: false } as const;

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
  const contact = [stop.contactName?.trim(), stop.contactPhone?.trim()].filter(Boolean).join(' · ');
  const label = stop.label.trim();
  const address = stop.address.trim();
  // The saved place name ("Kushal home") when there is one, else the address.
  const main = label || address || (kind === 'pickup' ? 'Choose pickup' : 'Choose drop');
  const caption = [kind === 'pickup' ? 'Pickup' : 'Drop', contact].filter(Boolean).join(' · ');

  return (
    <AppView row className="items-center">
      <AppView center className="w-5">
        <PinGlyph kind={kind} size={kind === 'pickup' ? 12 : 14} />
      </AppView>
      <AppView className="ml-2.5 flex-1">
        <AppText numberOfLines={1} style={LINE_STYLE} className="text-label-xs text-muted">
          {caption}
        </AppText>
        <AppText
          numberOfLines={1}
          style={LINE_STYLE}
          className="mt-0.5 text-label-md font-semibold text-foreground"
        >
          {main}
        </AppText>
      </AppView>
    </AppView>
  );
}

function RoutePill({
  icon,
  label,
  onPress,
  accessibilityLabel,
}: {
  icon: 'plus' | 'pencil';
  label: string;
  onPress: () => void;
  accessibilityLabel: string;
}) {
  return (
    <AppPressable
      onPress={onPress}
      pressScale={0.95}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className="h-7 flex-row items-center gap-1 rounded-full bg-surface-muted px-2.5 active:bg-border"
    >
      <Icon name={icon} size={12} tone="foreground" />
      <AppText style={LINE_STYLE} className="text-label-xs font-semibold text-foreground">
        {label}
      </AppText>
    </AppPressable>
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
  const stopsText = stopCount > 0 ? `${stopCount} stop${stopCount > 1 ? 's' : ''}` : null;
  return (
    <AppView
      row
      className="items-center rounded-2xl border border-black/5 bg-surface py-2.5 pl-1 pr-2 shadow-search"
    >
      <AppPressable
        onPress={onBack}
        pressScale={0.92}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        className="mr-1 size-10 items-center justify-center rounded-full active:bg-surface-muted"
      >
        <Icon name="chevron.left" size={20} tone="foreground" />
      </AppPressable>

      <AppView className="flex-1">
        <AppPressable
          onPress={onEditLocations}
          pressScale={0.99}
          accessibilityRole="button"
          accessibilityLabel={`Pickup ${pickup.label || pickup.address}. Edit locations`}
        >
          <StopLine kind="pickup" stop={pickup} />
        </AppPressable>

        {/* The dashed line joining the pins, with the stop count and the add / edit pills. */}
        <AppView row className="h-9 items-center">
          <AppView className="h-full w-5 items-center">
            <AppView className="h-full border-l border-dashed border-border-strong" />
          </AppView>
          <AppView row className="ml-2.5 flex-1 items-center gap-1.5">
            {stopsText ? (
              <AppText style={LINE_STYLE} className="mr-0.5 text-label-xs font-semibold text-muted">
                +{stopsText}
              </AppText>
            ) : null}
            {onAddStop ? (
              <RoutePill
                icon="plus"
                label="Add stop"
                onPress={onAddStop}
                accessibilityLabel="Add stop"
              />
            ) : null}
            <RoutePill
              icon="pencil"
              label="Edit"
              onPress={onEditLocations}
              accessibilityLabel="Edit locations"
            />
          </AppView>
        </AppView>

        <AppPressable
          onPress={onEditLocations}
          pressScale={0.99}
          accessibilityRole="button"
          accessibilityLabel={`Drop ${drop.label || drop.address}${
            stopsText ? `, ${stopsText} in between` : ''
          }. Edit locations`}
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
          accessibilityLabel="Swap pickup and drop"
          className="ml-2 size-10 items-center justify-center rounded-full bg-surface-muted active:bg-border"
        >
          <Icon name="arrow.up.arrow.down" size={18} tone="foreground" />
        </AppPressable>
      ) : null}
    </AppView>
  );
}

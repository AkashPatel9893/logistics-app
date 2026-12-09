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
  // "Kushal home · Wisemen Tailormade, 10th Main…" when both differ, else whichever there is.
  const both = Boolean(label && address && label !== address);
  const single = label || address || (kind === 'pickup' ? 'Pickup' : 'Drop');

  return (
    <AppView row className="items-center">
      <AppView center className="w-5">
        <PinGlyph kind={kind} size={kind === 'pickup' ? 12 : 14} />
      </AppView>
      <AppView className="ml-2.5 flex-1">
        {contact ? (
          <AppText numberOfLines={1} style={LINE_STYLE} className="text-[13px] text-muted">
            {contact}
          </AppText>
        ) : null}
        <AppText
          numberOfLines={1}
          style={LINE_STYLE}
          className="mt-0.5 text-[14px] text-foreground-secondary"
        >
          {both ? (
            <>
              <AppText className="text-[14px] font-semibold text-foreground">{label}</AppText>
              {` · ${address}`}
            </>
          ) : (
            single
          )}
        </AppText>
      </AppView>
    </AppView>
  );
}

/**
 * The route as plain line items, with the back arrow at the left: the pickup row (green dot, contact, address) and the drop row
 * (red pin, contact, place · address) joined by a dashed line, a swap button on the right, and
 * "Add Stop" / "Edit Locations" under a divider. Tapping the rows also edits the locations.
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
  return (
    <AppView className="overflow-hidden rounded-2xl border border-black/5 bg-surface shadow-search">
      <AppView row className="items-center py-3 pl-1 pr-2">
        <AppPressable
          onPress={onBack}
          pressScale={0.92}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="mr-1 size-11 items-center justify-center rounded-full active:bg-surface-muted"
        >
          <Icon name="chevron.left" size={20} tone="foreground" />
        </AppPressable>
        <AppPressable
          onPress={onEditLocations}
          pressScale={0.99}
          accessibilityRole="button"
          accessibilityLabel={`Pickup ${pickup.label || pickup.address}, drop ${drop.label || drop.address}${
            stopCount > 0 ? `, ${stopCount} stop${stopCount > 1 ? 's' : ''} in between` : ''
          }. Edit locations`}
          className="flex-1"
        >
          <StopLine kind="pickup" stop={pickup} />
          {/* The dashed line joining the pins; with stops it gets its own row and a "+1 stop" pill
              so the pill never touches the drop's contact line. */}
          <AppView row className={stopCount > 0 ? 'h-9 items-center' : 'h-4'}>
            <AppView className="h-full w-5 items-center">
              <AppView className="h-full border-l border-dashed border-border-strong" />
            </AppView>
            {stopCount > 0 ? (
              <AppView className="ml-2.5 rounded-full bg-surface-muted px-2.5 py-1">
                <AppText style={LINE_STYLE} className="text-[12px] font-semibold text-foreground">
                  +{stopCount} stop{stopCount > 1 ? 's' : ''}
                </AppText>
              </AppView>
            ) : null}
          </AppView>
          <StopLine kind="drop" stop={drop} />
        </AppPressable>

        {onSwap ? (
          <AppPressable
            onPress={onSwap}
            pressScale={0.92}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Swap pickup and drop"
            className="ml-2 size-11 items-center justify-center rounded-full bg-surface-muted active:bg-border"
          >
            <Icon name="arrow.up.arrow.down" size={18} tone="foreground" />
          </AppPressable>
        ) : null}
      </AppView>

      <AppView row className="border-t border-divider bg-surface-muted/50">
        {onAddStop ? (
          <>
            <AppPressable
              onPress={onAddStop}
              accessibilityRole="button"
              accessibilityLabel="Add stop"
              className="h-11 flex-1 flex-row items-center justify-center gap-2 active:bg-surface-muted"
            >
              <Icon name="plus.circle.fill" size={18} tone="foreground" />
              <AppText className="text-[14px] font-semibold text-foreground">Add Stop</AppText>
            </AppPressable>
            <AppView className="my-2.5 w-px bg-divider" />
          </>
        ) : null}
        <AppPressable
          onPress={onEditLocations}
          accessibilityRole="button"
          accessibilityLabel="Edit locations"
          className="h-11 flex-1 flex-row items-center justify-center gap-2 active:bg-surface-muted"
        >
          <Icon name="pencil" size={16} tone="foreground" />
          <AppText className="text-[14px] font-semibold text-foreground">Edit Locations</AppText>
        </AppPressable>
      </AppView>
    </AppView>
  );
}

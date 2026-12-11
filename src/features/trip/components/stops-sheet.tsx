import { useState, type ReactNode } from 'react';

import { AppPressable, AppText, AppView, Button, Icon, CloseButton } from '@/components/ui';
import { GestureScrollView } from '@/services/native/gesture';
import { useSharedValue } from '@/theme/motion';
import { cn } from '@/utils/cn';
import { placeLine } from '@/utils/place-line';
import { type DraftStop, type TripDraft } from '@/store';

import { DraggableStopRow, STOP_ROW_HEIGHT } from './draggable-stop-row';
import { StopBadge } from './stop-badge';

export interface StopsSheetProps {
  mode?: 'add' | 'edit';
  draft: TripDraft;
  stops: DraftStop[];
  maxDrops: number;
  pickupContact: string;
  listMaxHeight: number;
  canConfirm: boolean;
  onLayoutHeight: (height: number) => void;
  onPressPickup: () => void;
  onPressStop: (index: number) => void;
  onMoveStop: (from: number, to: number) => void;
  onRemoveStop: (index: number) => void;
  onAddStop: () => void;
  onConfirm: () => void;
}

/**
 * Add stops' bottom sheet: a centred title over one grouped card (pickup, the drops, "Add a
 * stop") joined by a line down the left, with a drag handle in each drop row and its remove
 * cross outside the card, then the confirm button.
 */
export function StopsSheet({
  mode,
  draft,
  stops,
  maxDrops,
  pickupContact,
  listMaxHeight,
  canConfirm,
  onLayoutHeight,
  onPressPickup,
  onPressStop,
  onMoveStop,
  onRemoveStop,
  onAddStop,
  onConfirm,
}: StopsSheetProps) {
  const dragIndex = useSharedValue(-1);
  const dragOffset = useSharedValue(0);
  const [isDragging, setIsDragging] = useState(false);

  const canAdd = stops.length < maxDrops;
  const canRemove = stops.length > 1;
  // Every row keeps the cross column's width, so the card's right edge lines up.
  const outsideColumn = canRemove ? <AppView className="w-9" /> : null;

  return (
    <AppView
      className="absolute inset-x-0 bottom-0 rounded-t-[28px] bg-surface pb-safe-offset-3 shadow-sheet"
      onLayout={(event) => onLayoutHeight(Math.round(event.nativeEvent.layout.height))}
    >
      <AppView className="items-center pb-1 pt-2">
        <AppView className="h-1 w-9 rounded-full bg-border-strong" />
      </AppView>
      <AppText
        accessibilityRole="header"
        className="mt-2 px-4 text-center text-heading-xs font-bold text-foreground"
      >
        {mode === 'edit' ? 'Edit locations' : 'Add stops'}
      </AppText>
      <AppText className="mb-4 mt-0.5 px-4 text-center text-label-xs text-muted">
        {stops.length}/{maxDrops} drops{canRemove ? ' · hold ≡ and drag to reorder' : ''}
      </AppText>

      <GestureScrollView
        style={{ maxHeight: listMaxHeight }}
        contentContainerClassName="px-4"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        bounces={false}
        scrollEnabled={!isDragging}
      >
        <AppView className="flex-row" style={{ height: STOP_ROW_HEIGHT }}>
          <AppPressable
            onPress={onPressPickup}
            accessibilityRole="button"
            accessibilityLabel={`Pickup: ${draft.pickupLabel || 'not set'}. Tap to change.`}
            className="relative flex-1 flex-row items-center rounded-t-2xl bg-surface-muted"
          >
            <Rail first>
              <StopBadge kind="pickup" />
            </Rail>
            <RowText
              title={placeLine(draft.pickupLabel, draft.pickupAddress) || 'Pickup location'}
              subtitle={pickupContact}
              endPad
            />
            <AppView
              pointerEvents="none"
              className="absolute bottom-0 left-12 right-0 h-px bg-border/70"
            />
          </AppPressable>
          {outsideColumn}
        </AppView>

        {stops.map((stop, index) => {
          const isFinal = index === stops.length - 1;
          const isLastInCard = isFinal && !canAdd;
          const contact = [stop.details?.contactName, stop.details?.contactPhone]
            .filter(Boolean)
            .join(' · ');
          return (
            <DraggableStopRow
              key={`${index}:${stop.label}`}
              index={index}
              count={stops.length}
              dragIndex={dragIndex}
              dragOffset={dragOffset}
              onMove={onMoveStop}
              onDragChange={setIsDragging}
              accessibilityLabel={`Reorder stop ${index + 1}`}
              cardClassName={isLastInCard ? 'rounded-b-2xl' : undefined}
              divider={!isLastInCard}
              trailing={
                canRemove ? (
                  <AppView center className="w-9">
                    <CloseButton
                      onPress={() => onRemoveStop(index)}
                      label={`Remove stop ${index + 1}`}
                      tone="icon"
                      className="-mr-1.5"
                    />
                  </AppView>
                ) : null
              }
            >
              <AppPressable
                onPress={() => onPressStop(index)}
                accessibilityRole="button"
                accessibilityLabel={
                  stop.label
                    ? `Stop ${index + 1}: ${stop.label}. Tap to change.`
                    : `Choose stop ${index + 1}`
                }
                className="h-full flex-1 flex-row items-center"
              >
                <Rail last={isLastInCard}>
                  <StopBadge kind={isFinal ? 'final' : 'stop'} number={index + 1} />
                </Rail>
                {stop.label ? (
                  <RowText
                    title={placeLine(stop.label, stop.address)}
                    subtitle={contact || 'Add receiver details'}
                    warn={Boolean(stop.region && !stop.details)}
                    endPad={stops.length === 1}
                  />
                ) : (
                  <RowText
                    title={isFinal ? 'Where to drop?' : `Add stop ${index + 1}`}
                    placeholder
                    endPad={stops.length === 1}
                  />
                )}
              </AppPressable>
            </DraggableStopRow>
          );
        })}

        {canAdd ? (
          <AppView className="flex-row" style={{ height: STOP_ROW_HEIGHT }}>
            <AppPressable
              onPress={onAddStop}
              accessibilityRole="button"
              accessibilityLabel="Add a stop"
              className="flex-1 flex-row items-center rounded-b-2xl bg-surface-muted"
            >
              <Rail last>
                <Icon name="plus" size={20} tone="foreground" />
              </Rail>
              <RowText title="Add a stop" placeholder endPad />
            </AppPressable>
            {outsideColumn}
          </AppView>
        ) : (
          <AppText className="pt-2.5 text-center text-label-xs text-subtle">
            That&apos;s the most stops for one trip ({maxDrops}).
          </AppText>
        )}
      </GestureScrollView>

      <AppView className="mt-4 h-px bg-divider" />
      <AppView className="px-4 pt-4">
        <Button
          label={!canConfirm ? 'Add details for every stop' : mode ? 'Done' : 'Select vehicle'}
          variant="primary"
          disabled={!canConfirm}
          onPress={onConfirm}
        />
      </AppView>
    </AppView>
  );
}

/** The left column: the stop's badge on a line joining it to the rows above and below. */
function Rail({
  first = false,
  last = false,
  children,
}: {
  first?: boolean;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <AppView className="h-full w-12 items-center justify-center">
      <AppView className={cn('absolute top-0 h-1/2 w-[2px] bg-foreground', first && 'opacity-0')} />
      <AppView
        className={cn('absolute bottom-0 h-1/2 w-[2px] bg-foreground', last && 'opacity-0')}
      />
      <AppView center className="size-7 rounded-full bg-surface-muted">
        {children}
      </AppView>
    </AppView>
  );
}

function RowText({
  title,
  subtitle,
  placeholder = false,
  warn = false,
  endPad = false,
}: {
  title: string;
  subtitle?: string;
  placeholder?: boolean;
  warn?: boolean;
  endPad?: boolean;
}) {
  return (
    <AppView className={cn('h-full flex-1 justify-center', endPad ? 'pr-4' : 'pr-2')}>
      <AppText
        numberOfLines={1}
        className={cn(
          'text-label-md',
          placeholder ? 'font-medium text-subtle' : 'font-semibold text-foreground',
        )}
      >
        {title}
      </AppText>
      {subtitle ? (
        <AppText
          numberOfLines={1}
          className={cn('mt-0.5 text-label-xs', warn ? 'font-semibold text-warning' : 'text-muted')}
        >
          {subtitle}
        </AppText>
      ) : null}
    </AppView>
  );
}

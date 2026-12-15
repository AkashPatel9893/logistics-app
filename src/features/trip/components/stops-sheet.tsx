import { useMapOverlayInset } from '@/components/layout';
import { useState, type ReactNode } from 'react';

import { AppPressable, AppText, AppView, Button, Icon, CloseButton } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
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
  const { t } = useTranslation();
  const sideInset = useMapOverlayInset();
  const dragIndex = useSharedValue(-1);
  const dragOffset = useSharedValue(0);
  const [isDragging, setIsDragging] = useState(false);

  const canAdd = stops.length < maxDrops;
  const canRemove = stops.length > 1;
  // Every row keeps the cross column's width, so the card's right edge lines up.
  const outsideColumn = canRemove ? <AppView className="w-9" /> : null;

  return (
    <AppView
      style={{ left: sideInset, right: sideInset }}
      className="absolute bottom-0 rounded-t-[28px] bg-surface pb-safe-offset-3 shadow-sheet"
      onLayout={(event) => onLayoutHeight(Math.round(event.nativeEvent.layout.height))}
    >
      <AppView className="items-center pb-1 pt-2">
        <AppView className="h-1 w-9 rounded-full bg-border-strong" />
      </AppView>
      <AppText
        accessibilityRole="header"
        className="mt-2 px-4 text-center text-heading-xs font-bold text-foreground"
      >
        {mode === 'edit' ? t('trip.editLocationsTitle') : t('trip.addStopsTitle')}
      </AppText>
      <AppText className="mb-4 mt-0.5 px-4 text-center text-label-xs text-muted">
        {t('trip.dropsProgress', { count: stops.length, max: maxDrops })}
        {canRemove ? t('trip.dragToReorder') : ''}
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
            accessibilityLabel={`${t('home.pickup')}: ${draft.pickupLabel || t('place.pickupLocation')}`}
            className="relative flex-1 flex-row items-center rounded-t-2xl bg-surface-muted"
          >
            <Rail first>
              <StopBadge kind="pickup" />
            </Rail>
            <RowText
              title={placeLine(draft.pickupLabel, draft.pickupAddress) || t('place.pickupLocation')}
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
              accessibilityLabel={t('place.stopN', { n: index + 1 })}
              cardClassName={isLastInCard ? 'rounded-b-2xl' : undefined}
              divider={!isLastInCard}
              trailing={
                canRemove ? (
                  <AppView center className="w-9">
                    <CloseButton
                      onPress={() => onRemoveStop(index)}
                      label={`${t('common.remove')} ${t('place.stopN', { n: index + 1 })}`}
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
                    ? `${t('place.stopN', { n: index + 1 })}: ${stop.label}`
                    : t('trip.addStopN', { n: index + 1 })
                }
                className="h-full flex-1 flex-row items-center"
              >
                <Rail last={isLastInCard}>
                  <StopBadge kind={isFinal ? 'final' : 'stop'} number={index + 1} />
                </Rail>
                {stop.label ? (
                  <RowText
                    title={placeLine(stop.label, stop.address)}
                    subtitle={contact || t('place.addReceiverDetails')}
                    warn={Boolean(stop.region && !stop.details)}
                    endPad={stops.length === 1}
                  />
                ) : (
                  <RowText
                    title={isFinal ? t('place.whereDrop') : t('trip.addStopN', { n: index + 1 })}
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
              accessibilityLabel={t('trip.addAStop')}
              className="flex-1 flex-row items-center rounded-b-2xl bg-surface-muted"
            >
              <Rail last>
                <Icon name="plus" size={20} tone="foreground" />
              </Rail>
              <RowText title={t('trip.addAStop')} placeholder endPad />
            </AppPressable>
            {outsideColumn}
          </AppView>
        ) : (
          <AppText className="pt-2.5 text-center text-label-xs text-subtle">
            {t('trip.maxStopsReached', { max: maxDrops })}
          </AppText>
        )}
      </GestureScrollView>

      <AppView className="mt-4 h-px bg-divider" />
      <AppView className="px-4 pt-4">
        <Button
          label={
            !canConfirm
              ? t('trip.addDetailsAllStops')
              : mode
                ? t('common.done')
                : t('trip.selectVehicle')
          }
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
      <AppView className={cn('absolute top-0 h-1/2 w-[2px] bg-brand/50', first && 'opacity-0')} />
      <AppView className={cn('absolute bottom-0 h-1/2 w-[2px] bg-brand/50', last && 'opacity-0')} />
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

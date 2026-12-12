import type { ReactNode } from 'react';

import type { SharedValue } from '@/theme/motion';

import type { PickerStep } from '../hooks/use-select-location-map';
import {
  LocationSearchBody,
  LocationSearchHeader,
  type LocationSearchState,
} from './location-search-list';
import { AppView, Icon } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';

import { MORPH_HEADER_HEIGHT, MorphSheet, SheetHeaderRow } from './morph-sheet';

export interface SearchFlowSheetProps {
  step: PickerStep;
  markerKind: 'pickup' | 'drop';
  listHeight: number;
  bottomInset: number;
  /** Shrinks the details step to its pill (while the map's search field is in use). */
  detailsCollapsed: boolean;
  /** Tapping the details pill (or dragging it up) opens the details again. */
  onExpandDetails: () => void;
  /** The keyboard's height: lifts the details step while typing in it. */
  keyboardHeight: number;
  topValue: SharedValue<number>;
  list: { state: LocationSearchState; dropPlaceholder?: string; onBack: () => void };
  /** The pin step's pill: the address under the pin; tapping it confirms the spot. */
  pin: { title: string; isBusy: boolean; isConfirming: boolean; onConfirm: () => void };
  details: { title: string; subtitle: string; body: ReactNode };
  /** To the pin pill ("On map", or dragging the list or details down). */
  onShowPin: () => void;
  /** Back to the list (dragging the pill up). */
  onShowList: () => void;
}

/**
 * The address flow opened on the list: list → pin pill → details, all one sheet that shrinks
 * into the floating pill and grows back out of it (see MorphSheet).
 */
export function SearchFlowSheet({
  step,
  markerKind,
  listHeight,
  bottomInset,
  detailsCollapsed,
  onExpandDetails,
  keyboardHeight,
  topValue,
  list,
  pin,
  details,
  onShowPin,
  onShowList,
}: SearchFlowSheetProps) {
  const { t } = useTranslation();
  if (step === 'search') {
    return (
      <MorphSheet
        stepKey="search"
        fixedHeight={listHeight}
        surfaceClassName="bg-grouped"
        topValue={topValue}
        onDragDown={onShowPin}
        header={<LocationSearchHeader title={list.state.heading.title} onBack={list.onBack} />}
      >
        <LocationSearchBody
          state={list.state}
          bottomInset={bottomInset}
          dropPlaceholder={list.dropPlaceholder}
        />
      </MorphSheet>
    );
  }

  if (step === 'pin') {
    const canConfirm = !pin.isBusy && !pin.isConfirming;
    return (
      <MorphSheet
        stepKey="pin"
        fixedHeight={MORPH_HEADER_HEIGHT}
        pillGap={bottomInset + 16}
        topValue={topValue}
        onDragUp={onShowList}
        header={
          <SheetHeaderRow
            markerKind={markerKind}
            title={pin.title}
            subtitle={pin.isConfirming ? t('place.checkingSpot') : t('place.tapConfirmSpot')}
            bordered={false}
            onPress={() => {
              if (canConfirm) pin.onConfirm();
            }}
            accessibilityHint={t('place.tapConfirmSpot')}
            trailing={<PillChevron />}
          />
        }
      >
        {null}
      </MorphSheet>
    );
  }

  if (detailsCollapsed) {
    // Above the keyboard, so it stays in sight while searching.
    return (
      <MorphSheet
        stepKey="details-pill"
        onDragUp={onExpandDetails}
        fixedHeight={MORPH_HEADER_HEIGHT}
        pillGap={keyboardHeight > 0 ? 16 : bottomInset + 16}
        bottomOffset={keyboardHeight}
        topValue={topValue}
        header={
          <SheetHeaderRow
            markerKind={markerKind}
            title={details.title}
            subtitle={t('place.tapAddDetails')}
            bordered={false}
            onPress={onExpandDetails}
            accessibilityHint={t('place.tapAddDetails')}
            trailing={<PillChevron />}
          />
        }
      >
        {null}
      </MorphSheet>
    );
  }

  return (
    <MorphSheet
      stepKey="details"
      topValue={topValue}
      bottomOffset={keyboardHeight}
      onDragDown={onShowPin}
      header={
        <SheetHeaderRow markerKind={markerKind} title={details.title} subtitle={details.subtitle} />
      }
    >
      {details.body}
    </MorphSheet>
  );
}

function PillChevron() {
  return (
    <AppView center className="size-9 rounded-full bg-surface-muted">
      <Icon name="chevron.up" size={17} tone="foreground" />
    </AppView>
  );
}

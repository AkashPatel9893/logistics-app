import { AppScrollView } from '@/components/layout';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { placeLine } from '@/utils/place-line';
import type { DisplayAddress } from '../recent-addresses';
import type { TripDraft } from '@/store';

import { AddressSearchCard } from './address-search-card';
import { LocationResultsCard } from './location-results-card';
import {
  SearchEmptyState,
  SearchQuickActions,
  SetOnMapRow,
  type QuickAction,
} from './search-quick-actions';

/** Everything the list needs, from `useLocationSelect` (kept in the screen: it navigates). */
export interface LocationSearchState {
  draft: TripDraft;
  isPickupMode: boolean;
  stopIndex?: number;
  heading: { title: string; subtitle: string };
  query: string;
  setQuery: (query: string) => void;
  trimmedQuery: string;
  isSearching: boolean;
  isResolving: boolean;
  isLoading: boolean;
  isSavedOnly: boolean;
  showAllPlaces: () => void;
  showNoResults: boolean;
  isCurrentLocationUnserved: boolean;
  results: DisplayAddress[];
  currentLabel: string;
  quickActions: QuickAction[];
  pickupContactName: string;
  pickupContactPhone: string;
  openPickupSearch: () => void;
  openOnMap: () => void;
  openAddStops?: () => void;
  handleSelect: (item: DisplayAddress) => void;
  handleToggleFavorite: (item: DisplayAddress) => void;
  handleSwap?: () => void;
}

/** The list step's header row: back, and the title in the middle. */
export function LocationSearchHeader({ title, onBack }: { title: string; onBack: () => void }) {
  const { t } = useTranslation();
  return (
    <AppView row className="min-h-14 items-center px-2 py-1.5">
      <AppPressable
        onPress={onBack}
        pressScale={0.92}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t('common.goBack')}
        className="size-11 items-center justify-center rounded-full active:bg-surface-muted"
      >
        <AppView className="-ml-0.5">
          <Icon name="chevron.left" size={24} tone="foreground" />
        </AppView>
      </AppPressable>
      <AppText
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        className="flex-1 text-center text-heading-xs font-bold text-foreground"
      >
        {title}
      </AppText>
      {/* Balances the back button, so the title sits in the middle. */}
      <AppView className="size-11" />
    </AppView>
  );
}

export interface LocationSearchBodyProps {
  state: LocationSearchState;
  bottomInset: number;
  dropPlaceholder?: string;
}

/**
 * The list step's body: route box, quick chips, saved / recent / searched places and "Set
 * location on map". "On map" and that row hand over to the pin step of the same sheet.
 */
export function LocationSearchBody({
  state,
  bottomInset,
  dropPlaceholder,
}: LocationSearchBodyProps) {
  const { t } = useTranslation();
  const { draft, isPickupMode, stopIndex, trimmedQuery, isLoading, results, isSavedOnly } = state;

  return (
    <AppView className="flex-1">
      <AddressSearchCard
        isPickupMode={isPickupMode}
        showDrop={!isPickupMode}
        pickupLabel={placeLine(draft.pickupLabel, draft.pickupAddress)}
        pickupContactName={state.pickupContactName}
        pickupContactPhone={state.pickupContactPhone}
        onPickupPress={state.openPickupSearch}
        dropLabel={draft.dropLabel}
        onDropPress={state.openOnMap}
        query={state.query}
        onChangeQuery={state.setQuery}
        onSubmit={() => results[0] && state.handleSelect(results[0])}
        isSearching={state.isSearching || state.isResolving}
        stopNumber={stopIndex !== undefined ? stopIndex + 1 : undefined}
        dropPlaceholder={dropPlaceholder}
        onAddStop={state.openAddStops}
        onSwap={state.handleSwap}
      />

      {trimmedQuery ? null : (
        // A plain wrapper, so the horizontal chip row keeps its own height in this column.
        <AppView>
          <SearchQuickActions actions={state.quickActions} />
        </AppView>
      )}

      <AppScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="flex-grow pt-1"
        contentContainerStyle={{ paddingBottom: bottomInset + 24 }}
      >
        {state.isCurrentLocationUnserved && (!draft.pickupRegion || draft.isPickupCarriedOver) ? (
          <AppView className="mx-4 mb-3 rounded-2xl bg-brand-tint p-4">
            <AppText className="text-label-sm font-bold text-foreground">
              {t('place.unservedTitle')}
            </AppText>
            <AppText className="mt-1 text-label-sm text-muted">
              {draft.pickupRegion ? t('place.unservedKeptPickup') : t('place.unservedChooseCity')}
            </AppText>
          </AppView>
        ) : null}

        {!isLoading && results.length === 0 && !trimmedQuery && !isSavedOnly ? (
          <SearchEmptyState
            title={isPickupMode ? t('place.findPickup') : t('place.findDrop')}
            hint={t('place.searchHint')}
          />
        ) : null}

        <LocationResultsCard
          isLoading={isLoading}
          results={results}
          currentLabel={state.currentLabel}
          showNoResults={state.showNoResults}
          isSavedOnly={isSavedOnly}
          onShowAll={state.showAllPlaces}
          trimmedQuery={trimmedQuery}
          onSelect={state.handleSelect}
          onToggleFavorite={state.handleToggleFavorite}
          distanceFrom={isPickupMode ? null : draft.pickupRegion}
        />

        {isLoading ? null : <SetOnMapRow onPress={state.openOnMap} />}
      </AppScrollView>
    </AppView>
  );
}

import { useEffect, useRef, useState, type RefObject } from 'react';

import { AppSpinner, EmptyState } from '@/components/feedback';
import { AnimatedView, AppScrollView, useMapOverlayInset } from '@/components/layout';
import {
  AppPressable,
  AppText,
  AppTextInput,
  AppView,
  Icon,
  type AppTextInputInstance,
  type IconName,
  CloseButton,
} from '@/components/ui';
import { cn } from '@/utils/cn';
import { useTranslation } from '@/lib/i18n';
import type { GeoPoint } from '@/utils/geo';
import {
  DURATION,
  ENTER_EASE_OUT,
  FadeIn,
  FadeOut,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from '@/theme/motion';
import { Keyboard } from '@/services/native/native';

import { useSavedAndRecentPlaces, type DisplayAddress } from '../hooks/use-address-search';
import { useMapPlaceSearch } from '../hooks/use-map-place-search';

const BAR_HEIGHT = 48;
/** The saved / recent list never grows past this; it scrolls inside. */
const SUGGESTIONS_MAX_HEIGHT = 320;
const SIDE = 16;
const GAP = 10;

export interface MapSearchBarProps {
  topInset: number;
  near: GeoPoint;
  onSelect: (point: GeoPoint, place: { label: string; address: string }) => void;
  onFocusChange?: (isFocused: boolean) => void;
  onBack?: () => void;
  placeholder?: string;
  inputRef?: RefObject<AppTextInputInstance | null>;
  onRequestFocus?: () => void;
  /** Hide the results list (the query is kept), e.g. while the details sheet is open over it. */
  hideResults?: boolean;
}

/** A plain cross (the icon font only has the circled one). */
function placeIcon(place: DisplayAddress): IconName {
  if (place.iconType === 'home') return 'house';
  if (place.iconType === 'work') return 'storefront.fill';
  return place.isSaved || place.isFavorite ? 'heart' : 'clock';
}

function SectionLabel({ children }: { children: string }) {
  return (
    <AppText className="px-4 pb-1 pt-3 text-label-xs font-bold uppercase tracking-wider text-muted">
      {children}
    </AppText>
  );
}

function SuggestionRow({ place, onPress }: { place: DisplayAddress; onPress: () => void }) {
  return (
    <AppPressable
      onPress={onPress}
      accessibilityLabel={`${place.name}, ${place.address}`}
      className="flex-row items-center px-4 py-3 active:bg-surface-muted"
    >
      <AppView center className="size-8 rounded-full bg-surface-muted">
        <Icon name={placeIcon(place)} size={15} tone="foreground" />
      </AppView>
      <AppView className="ml-3 flex-1">
        <AppText numberOfLines={1} className="text-label-md font-semibold text-foreground">
          {place.name}
        </AppText>
        <AppText numberOfLines={1} className="mt-0.5 text-label-xs text-muted">
          {place.address}
        </AppText>
      </AppView>
    </AppPressable>
  );
}

function HighlightedName({ name, query }: { name: string; query: string }) {
  const index = name.toLowerCase().indexOf(query.toLowerCase());
  if (!query || index < 0) {
    return (
      <AppText numberOfLines={1} className="text-label-md font-semibold text-foreground">
        {name}
      </AppText>
    );
  }
  return (
    <AppText numberOfLines={1} className="text-label-md font-medium text-foreground-secondary">
      {name.slice(0, index)}
      <AppText className="text-label-md font-bold text-foreground">
        {name.slice(index, index + query.length)}
      </AppText>
      {name.slice(index + query.length)}
    </AppText>
  );
}

export function MapSearchBar({
  topInset,
  near,
  onSelect,
  onFocusChange,
  onBack,
  placeholder,
  inputRef,
  onRequestFocus,
  hideResults = false,
}: MapSearchBarProps) {
  const sideInset = useMapOverlayInset();
  const { t } = useTranslation();
  const effectivePlaceholder = placeholder ?? t('place.searchPlace');
  const [isFocused, setIsFocused] = useState(false);
  const ownInputRef = useRef<AppTextInputInstance>(null);
  const fieldRef = inputRef ?? ownInputRef;

  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidHide', () => fieldRef.current?.blur());
    return () => sub.remove();
  }, [fieldRef]);

  const {
    query,
    setQuery,
    trimmed,
    results,
    isOpen,
    isSearching,
    isResolving,
    showEmpty,
    handlePick,
  } = useMapPlaceSearch(near, onSelect);

  const top = topInset + 8;
  const edge = SIDE + sideInset;
  const barLeft = onBack ? edge + BAR_HEIGHT + GAP : edge;

  // 0 = resting (back button beside the bar), 1 = typing (bar full width, cross inside it).
  const focus = useSharedValue(0);
  useEffect(() => {
    focus.set(withTiming(isFocused ? 1 : 0, { duration: 260, easing: ENTER_EASE_OUT }));
  }, [focus, isFocused]);

  const barStyle = useAnimatedStyle(() => ({
    left: interpolate(focus.get(), [0, 1], [barLeft, edge]),
  }));
  const backStyle = useAnimatedStyle(() => ({
    opacity: 1 - focus.get(),
    transform: [{ translateX: -12 * focus.get() }, { scale: 1 - 0.15 * focus.get() }],
  }));
  const crossStyle = useAnimatedStyle(() => ({
    opacity: focus.get(),
    transform: [{ scale: 0.6 + 0.4 * focus.get() }],
  }));

  const suggestions = useSavedAndRecentPlaces();
  const pickSuggestion = (place: DisplayAddress) => {
    if (!place.location) return;
    Keyboard.dismiss();
    fieldRef.current?.blur();
    onSelect(place.location, { label: place.name, address: place.address });
  };

  const closeSearch = () => {
    setQuery('');
    fieldRef.current?.blur();
    Keyboard.dismiss();
  };

  return (
    <>
      {isFocused ? (
        // Tapping anywhere outside the bar and its results ends the search.
        <AppPressable
          onPress={() => {
            fieldRef.current?.blur();
            Keyboard.dismiss();
          }}
          pressScale={1}
          accessible={false}
          className="absolute inset-0 z-10"
        />
      ) : null}

      {onBack ? (
        <AnimatedView
          pointerEvents={isFocused ? 'none' : 'auto'}
          style={[{ top, left: edge, width: BAR_HEIGHT, height: BAR_HEIGHT }, backStyle]}
          className="absolute z-20"
        >
          <AppPressable
            onPress={onBack}
            pressScale={0.92}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={t('common.goBack')}
            className="size-full items-center justify-center rounded-full bg-surface shadow-search"
          >
            <AppView className="-ml-0.5">
              <Icon name="chevron.left" size={22} tone="foreground" />
            </AppView>
          </AppPressable>
        </AnimatedView>
      ) : null}

      <AnimatedView
        pointerEvents="box-none"
        style={[{ top, right: edge, height: BAR_HEIGHT }, barStyle]}
        className={cn(
          'absolute z-20 flex-row items-center rounded-full border-[1.5px] bg-surface pl-4 shadow-search',
          isFocused ? 'border-brand pr-1.5' : 'border-transparent pr-4',
        )}
      >
        <Icon name="magnifyingglass" size={18} tone={isFocused ? 'foreground' : 'icon-subtle'} />
        <AppView className="w-2.5" />
        <AppTextInput
          ref={fieldRef}
          value={query}
          onChangeText={setQuery}
          onFocus={() => {
            setIsFocused(true);
            onFocusChange?.(true);
          }}
          onBlur={() => {
            setIsFocused(false);
            onFocusChange?.(false);
          }}
          placeholder={effectivePlaceholder}
          accessibilityLabel={effectivePlaceholder}
          returnKeyType="search"
          onSubmitEditing={() => results[0] && handlePick(results[0])}
          autoCorrect={false}
          className="flex-1 self-stretch p-0 text-label-md font-medium text-foreground"
        />
        {isSearching || isResolving ? (
          <AppView center className="size-8">
            <AppSpinner tone="brand" />
          </AppView>
        ) : null}
        {isFocused ? (
          <AnimatedView style={crossStyle}>
            <CloseButton variant="filled" onPress={closeSearch} label={t('common.close')} />
          </AnimatedView>
        ) : null}
        {onRequestFocus ? (
          <AppPressable
            onPress={onRequestFocus}
            accessibilityRole="search"
            accessibilityLabel={effectivePlaceholder}
            className="absolute inset-0 rounded-full"
          />
        ) : null}
      </AnimatedView>

      {isFocused && !isOpen && suggestions.saved.length + suggestions.recent.length > 0 ? (
        <AnimatedView
          entering={FadeIn.duration(DURATION.small)}
          exiting={FadeOut.duration(DURATION.small)}
          style={{
            top: top + BAR_HEIGHT + 8,
            left: edge,
            right: edge,
            maxHeight: SUGGESTIONS_MAX_HEIGHT,
          }}
          className="absolute z-20 overflow-hidden rounded-2xl bg-surface shadow-search"
        >
          <AppScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="pb-2">
            {suggestions.saved.length > 0 ? (
              <SectionLabel>{t('account.saved')}</SectionLabel>
            ) : null}
            {suggestions.saved.map((place) => (
              <SuggestionRow
                key={`s-${place.id}`}
                place={place}
                onPress={() => pickSuggestion(place)}
              />
            ))}
            {suggestions.recent.length > 0 ? (
              <SectionLabel>{t('place.recent')}</SectionLabel>
            ) : null}
            {suggestions.recent.map((place) => (
              <SuggestionRow
                key={`r-${place.id}`}
                place={place}
                onPress={() => pickSuggestion(place)}
              />
            ))}
          </AppScrollView>
        </AnimatedView>
      ) : null}

      {!hideResults && isOpen && (results.length > 0 || showEmpty) ? (
        <AnimatedView
          entering={FadeIn.duration(DURATION.small)}
          exiting={FadeOut.duration(DURATION.small)}
          style={{
            top: top + BAR_HEIGHT + 8,
            left: edge,
            right: edge,
            maxHeight: SUGGESTIONS_MAX_HEIGHT,
          }}
          className="absolute z-20 overflow-hidden rounded-2xl bg-surface shadow-search"
        >
          {showEmpty ? (
            <EmptyState
              illustration="search"
              compact
              title={t('place.noPlacesFound')}
              subtitle={t('place.noPlacesMatch', { query: trimmed })}
            />
          ) : (
            <AppScrollView keyboardShouldPersistTaps="handled">
              {results.map((place, index) => (
                <AppView key={place.id}>
                  <AppPressable
                    onPress={() => handlePick(place)}
                    accessibilityLabel={`${place.name}, ${place.address}`}
                    className="flex-row items-center px-4 py-3 active:bg-surface-muted"
                  >
                    <AppView center className="size-8 rounded-full bg-surface-muted">
                      <Icon name="mappin" size={15} tone="foreground" />
                    </AppView>
                    <AppView className="ml-3 flex-1">
                      <HighlightedName name={place.name} query={trimmed} />
                      <AppText numberOfLines={1} className="mt-0.5 text-label-xs text-muted">
                        {place.address}
                      </AppText>
                    </AppView>
                  </AppPressable>
                  {index < results.length - 1 ? (
                    <AppView className="ml-[60px] h-px bg-border/70" />
                  ) : null}
                </AppView>
              ))}
            </AppScrollView>
          )}
        </AnimatedView>
      ) : null}
    </>
  );
}

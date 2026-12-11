import { useRef, useState } from 'react';

import { AppSpinner } from '@/components/feedback';
import {
  AppPressable,
  AppText,
  AppTextInput,
  AppView,
  Icon,
  type AppTextInputInstance,
  CloseButton,
} from '@/components/ui';
import { cn } from '@/utils/cn';

import { StopBadge } from './stop-badge';

export interface AddressSearchCardProps {
  isPickupMode: boolean;
  pickupLabel: string;
  pickupContactName?: string;
  pickupContactPhone?: string;
  onPickupPress: () => void;
  dropLabel?: string;
  onDropPress?: () => void;
  query: string;
  onChangeQuery: (query: string) => void;
  onSubmit: () => void;
  isSearching: boolean;
  dropPlaceholder?: string;
  stopNumber?: number;
  onAddStop?: () => void;
  showDrop?: boolean;
  onSwap?: () => void;
}

/** Every row in the route box has this height, so the line joining the markers lines up. */
const ROW_H = 56;

function SearchInput({
  inputRef,
  query,
  onChangeQuery,
  onSubmit,
  isSearching,
  placeholder,
  onFocusChange,
}: {
  inputRef: React.RefObject<AppTextInputInstance | null>;
  query: string;
  onChangeQuery: (query: string) => void;
  onSubmit: () => void;
  isSearching: boolean;
  placeholder: string;
  onFocusChange: (focused: boolean) => void;
}) {
  return (
    <>
      <AppTextInput
        ref={inputRef}
        autoFocus
        value={query}
        onChangeText={onChangeQuery}
        onFocus={() => onFocusChange(true)}
        onBlur={() => onFocusChange(false)}
        placeholder={placeholder}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        autoCorrect={false}
        className="flex-1 p-0 text-label-md font-medium text-foreground"
      />
      {isSearching ? (
        <AppSpinner tone="brand" />
      ) : query.length > 0 ? (
        <CloseButton
          variant="clear"
          onPress={() => onChangeQuery('')}
          label="Clear search"
          className="ml-2"
        />
      ) : null}
    </>
  );
}

/**
 * Pickup and drop live in one box, joined by a line between their markers, with the
 * "add stops" button just outside it. The row being typed in is the one that's focused.
 */
export function AddressSearchCard({
  isPickupMode,
  pickupLabel,
  pickupContactName = '',
  pickupContactPhone = '',
  onPickupPress,
  dropLabel,
  onDropPress,
  query,
  onChangeQuery,
  onSubmit,
  isSearching,
  dropPlaceholder = 'Where to drop?',
  stopNumber,
  onAddStop,
  onSwap,
  showDrop = true,
}: AddressSearchCardProps) {
  const inputRef = useRef<AppTextInputInstance>(null);
  const [isFocused, setIsFocused] = useState(false);

  const isStop = stopNumber !== undefined;
  const showPickupRow = !isStop;
  const showDropRow = isStop || showDrop;
  const hasTwoRows = showPickupRow && showDropRow;
  const pickupContact = [pickupContactName, pickupContactPhone].filter(Boolean).join(' · ');

  const pickupRow = isPickupMode ? (
    <AppView row className="items-center pr-4" style={{ height: ROW_H }}>
      <AppView className="w-12 items-center">
        <StopBadge kind="pickup" />
      </AppView>
      <SearchInput
        inputRef={inputRef}
        query={query}
        onChangeQuery={onChangeQuery}
        onSubmit={onSubmit}
        isSearching={isSearching}
        placeholder="Where to pick up?"
        onFocusChange={setIsFocused}
      />
    </AppView>
  ) : (
    <AppPressable
      onPress={onPickupPress}
      accessibilityLabel={
        pickupLabel ? `Pickup: ${pickupLabel}. Tap to change.` : 'Select pickup location'
      }
      className="flex-row items-center pr-4"
      style={{ height: ROW_H }}
    >
      <AppView className="w-12 items-center">
        <StopBadge kind="pickup" />
      </AppView>
      <AppView className="flex-1 pr-2">
        <AppText numberOfLines={1} className="text-label-md font-semibold text-foreground">
          {pickupLabel || 'Select pickup location'}
        </AppText>
        <AppText numberOfLines={1} className="mt-0.5 text-label-xs text-subtle">
          {pickupContact || 'Add sender details'}
        </AppText>
      </AppView>
      <Icon name="chevron.right" size={16} tone="icon-subtle" />
    </AppPressable>
  );

  const dropRow = !isPickupMode ? (
    <AppView row className="items-center pr-4" style={{ height: ROW_H }}>
      <AppView className="w-12 items-center">
        <StopBadge kind={isStop ? 'stop' : 'drop'} number={stopNumber} />
      </AppView>
      <SearchInput
        inputRef={inputRef}
        query={query}
        onChangeQuery={onChangeQuery}
        onSubmit={onSubmit}
        isSearching={isSearching}
        placeholder={dropPlaceholder}
        onFocusChange={setIsFocused}
      />
    </AppView>
  ) : (
    <AppPressable
      onPress={onDropPress}
      accessibilityLabel={`Drop: ${dropLabel || 'Select drop'}. Tap to change.`}
      className="flex-row items-center pr-4"
      style={{ height: ROW_H }}
    >
      <AppView className="w-12 items-center">
        <StopBadge kind="drop" />
      </AppView>
      <AppText numberOfLines={1} className="flex-1 pr-2 text-label-md font-medium text-foreground">
        {dropLabel || 'Where to drop?'}
      </AppText>
      <Icon name="chevron.right" size={16} tone="icon-subtle" />
    </AppPressable>
  );

  return (
    <AppView row className="mx-4 mb-3 items-center">
      <AppView
        className={cn(
          'flex-1 overflow-hidden rounded-2xl border-2 bg-surface',
          isFocused ? 'border-brand' : 'border-border-strong',
        )}
      >
        {showPickupRow ? pickupRow : null}
        {hasTwoRows ? <AppView className="ml-12 h-px bg-border" /> : null}
        {showDropRow ? dropRow : null}

        {hasTwoRows ? (
          // The line joining the pickup and drop markers, from just below one to just above the other.
          <AppView
            pointerEvents="none"
            accessible={false}
            className="absolute w-[2px] bg-foreground"
            style={{ left: 23, top: ROW_H / 2 + 12, height: ROW_H - 24 }}
          />
        ) : null}

        {hasTwoRows && onSwap ? (
          <AppPressable
            onPress={onSwap}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Swap pickup and drop"
            className="absolute right-10 size-8 items-center justify-center rounded-full border border-border bg-surface"
            style={{ top: ROW_H - 16 }}
          >
            <Icon name="arrow.up.arrow.down" size={14} tone="foreground" />
          </AppPressable>
        ) : null}
      </AppView>

      {onAddStop && !isPickupMode ? (
        <AppPressable
          onPress={onAddStop}
          pressScale={0.92}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="Add stops"
          className="ml-3 size-11 items-center justify-center rounded-full bg-surface-muted"
        >
          <Icon name="plus" size={20} tone="foreground" />
        </AppPressable>
      ) : null}
    </AppView>
  );
}

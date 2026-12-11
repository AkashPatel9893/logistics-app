import { useRef, useState } from 'react';

import { AppSpinner } from '@/components/feedback';
import {
  AppPressable,
  AppText,
  AppTextInput,
  AppView,
  CloseButton,
  Icon,
  type AppTextInputInstance,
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
        className="flex-1 self-stretch p-0 text-label-md font-medium text-foreground"
      />
      {isSearching ? (
        <AppView center className="ml-2 size-5">
          <AppSpinner tone="brand" />
        </AppView>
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

function RailCell({
  kind,
  number,
  topLine,
  bottomLine,
}: {
  kind: 'pickup' | 'drop' | 'stop';
  number?: number;
  topLine?: boolean;
  bottomLine?: boolean;
}) {
  return (
    <AppView accessible={false} className="w-12 items-center justify-center">
      {topLine ? <AppView className="absolute top-0 h-1/2 w-[2px] bg-foreground" /> : null}
      {bottomLine ? <AppView className="absolute bottom-0 h-1/2 w-[2px] bg-foreground" /> : null}
      <AppView center className="size-7 rounded-full bg-surface">
        <StopBadge kind={kind} number={number} />
      </AppView>
    </AppView>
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
    <AppView className="min-h-14 flex-row items-stretch">
      <RailCell kind="pickup" bottomLine={hasTwoRows} />
      <AppView row className="flex-1 items-center py-2 pr-3">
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
    </AppView>
  ) : (
    <AppPressable
      onPress={onPickupPress}
      accessibilityLabel={
        pickupLabel ? `Pickup: ${pickupLabel}. Tap to change.` : 'Select pickup location'
      }
      className="min-h-14 flex-row items-stretch"
    >
      <RailCell kind="pickup" bottomLine={hasTwoRows} />
      <AppView row className="flex-1 items-center py-2 pr-3">
        <AppView className="flex-1 pr-2">
          <AppText numberOfLines={1} className="text-label-md font-semibold text-foreground">
            {pickupLabel || 'Select pickup location'}
          </AppText>
          <AppText numberOfLines={1} className="mt-0.5 text-label-xs text-subtle">
            {pickupContact || 'Add sender details'}
          </AppText>
        </AppView>
        <Icon name="chevron.right" size={16} tone="icon-subtle" />
      </AppView>
    </AppPressable>
  );

  const dropRow = !isPickupMode ? (
    <AppView className="min-h-14 flex-row items-stretch">
      <RailCell kind={isStop ? 'stop' : 'drop'} number={stopNumber} topLine={hasTwoRows} />
      <AppView row className="flex-1 items-center py-2 pr-3">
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
    </AppView>
  ) : (
    <AppPressable
      onPress={onDropPress}
      accessibilityLabel={`Drop: ${dropLabel || 'Select drop'}. Tap to change.`}
      className="min-h-14 flex-row items-stretch"
    >
      <RailCell kind="drop" topLine={hasTwoRows} />
      <AppView row className="flex-1 items-center py-2 pr-3">
        <AppText
          numberOfLines={1}
          className="flex-1 pr-2 text-label-md font-medium text-foreground"
        >
          {dropLabel || 'Where to drop?'}
        </AppText>
        <Icon name="chevron.right" size={16} tone="icon-subtle" />
      </AppView>
    </AppPressable>
  );

  return (
    <AppView row className="mx-4 mb-3 items-center">
      <AppView
        row
        className={cn(
          'flex-1 items-center overflow-hidden rounded-2xl border-2 bg-surface',
          isFocused ? 'border-brand' : 'border-border-strong',
        )}
      >
        <AppView className="flex-1">
          {showPickupRow ? pickupRow : null}
          {hasTwoRows ? <AppView className="ml-12 h-px bg-border" /> : null}
          {showDropRow ? dropRow : null}
        </AppView>

        {hasTwoRows && onSwap ? (
          <AppPressable
            onPress={onSwap}
            pressScale={0.92}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Swap pickup and drop"
            className="mr-2.5 size-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-muted active:bg-border"
          >
            <Icon name="arrow.up.arrow.down" size={16} tone="foreground" />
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
          className="ml-3 size-11 shrink-0 items-center justify-center rounded-full bg-surface-muted active:bg-border"
        >
          <Icon name="plus" size={20} tone="foreground" />
        </AppPressable>
      ) : null}
    </AppView>
  );
}

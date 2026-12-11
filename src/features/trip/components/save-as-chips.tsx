import { AppText, AppView, ChoiceChip, TextField, type IconName } from '@/components/ui';

export type SaveAsLabel = 'home' | 'shop' | 'other';

const OPTIONS: readonly { value: SaveAsLabel; label: string; icon: IconName }[] = [
  { value: 'home', label: 'Home', icon: 'house.fill' },
  { value: 'shop', label: 'Shop', icon: 'storefront.fill' },
  { value: 'other', label: 'Other', icon: 'heart.fill' },
];

export interface SaveAsChipsProps {
  value: SaveAsLabel | null;
  onChange: (value: SaveAsLabel | null) => void;
  taken?: readonly SaveAsLabel[];
  customName?: string;
  onChangeCustomName?: (name: string) => void;
}

export function SaveAsChips({
  value,
  onChange,
  taken = [],
  customName = '',
  onChangeCustomName,
}: SaveAsChipsProps) {
  return (
    <AppView className="mb-1 mt-5">
      <AppText className="mb-2.5 text-label-sm font-semibold uppercase tracking-wide text-muted">
        Save this place{' '}
        <AppText className="text-label-sm normal-case tracking-normal text-subtle">
          (optional)
        </AppText>
      </AppText>
      <AppView className="flex-row flex-wrap gap-2.5">
        {OPTIONS.map((option) => {
          const isSelected = value === option.value;
          const isTaken = taken.includes(option.value);
          return (
            <ChoiceChip
              key={option.value}
              label={option.label}
              icon={option.icon}
              selected={isSelected}
              disabled={isTaken}
              accessibilityLabel={`Save as ${option.label}`}
              onPress={() => onChange(isSelected ? null : option.value)}
            />
          );
        })}
      </AppView>
      {taken.length > 0 ? (
        <AppText className="mt-2 text-label-xs text-subtle">
          {taken.map((label) => OPTIONS.find((o) => o.value === label)?.label).join(', ')} already
          saved. Use Other to name a new place.
        </AppText>
      ) : null}
      {value === 'other' && onChangeCustomName ? (
        <TextField
          variant="outlined"
          className="mt-3"
          value={customName}
          onChangeText={onChangeCustomName}
          placeholder="Name this place, e.g. Mom's house"
          maxLength={40}
          autoCapitalize="words"
          accessibilityLabel="Name for this place"
        />
      ) : null}
    </AppView>
  );
}

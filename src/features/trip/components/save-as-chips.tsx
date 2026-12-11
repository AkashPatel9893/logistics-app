import { AppPressable, AppText, AppTextInput, AppView, Icon, type IconName } from '@/components/ui';
import { cn } from '@/utils/cn';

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
      <AppView className="flex-row gap-2.5">
        {OPTIONS.map((option) => {
          const isSelected = value === option.value;
          const isTaken = taken.includes(option.value);
          return (
            <AppPressable
              key={option.value}
              disabled={isTaken}
              onPress={() => onChange(isSelected ? null : option.value)}
              accessibilityRole="button"
              accessibilityLabel={`Save as ${option.label}`}
              accessibilityState={{ selected: isSelected, disabled: isTaken }}
              className={cn(
                'flex-row items-center gap-2 rounded-full border px-4 py-2',
                isSelected ? 'border-brand bg-brand-soft' : 'border-border bg-surface',
                isTaken && 'opacity-40',
              )}
            >
              <Icon
                name={option.icon}
                size={15}
                tone={isSelected ? 'brand-strong' : 'foreground'}
              />
              <AppText
                className={cn(
                  'text-label-sm font-medium',
                  isSelected ? 'text-brand-strong' : 'text-foreground',
                )}
              >
                {option.label}
              </AppText>
            </AppPressable>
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
        <AppTextInput
          value={customName}
          onChangeText={onChangeCustomName}
          placeholder="Name this place, e.g. Mom's house"
          maxLength={40}
          autoCapitalize="words"
          accessibilityLabel="Name for this place"
          className="mt-3 rounded-xl border border-border-strong bg-surface px-4 py-3 text-label-sm font-medium text-foreground"
        />
      ) : null}
    </AppView>
  );
}

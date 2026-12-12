import { AppText, AppView, ChoiceChip, TextField, type IconName } from '@/components/ui';
import { useTranslation, type TranslationKey } from '@/lib/i18n';

export type SaveAsLabel = 'home' | 'shop' | 'other';

const OPTIONS: readonly { value: SaveAsLabel; labelKey: TranslationKey; icon: IconName }[] = [
  { value: 'home', labelKey: 'place.categoryHome', icon: 'house.fill' },
  { value: 'shop', labelKey: 'place.categoryShop', icon: 'storefront.fill' },
  { value: 'other', labelKey: 'place.categoryOther', icon: 'heart.fill' },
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
  const { t } = useTranslation();
  const takenLabels = taken
    .map((label) => {
      const match = OPTIONS.find((o) => o.value === label);
      return match ? t(match.labelKey) : '';
    })
    .filter(Boolean)
    .join(', ');

  return (
    <AppView className="mb-1 mt-5">
      <AppText className="mb-2.5 text-label-sm font-semibold uppercase tracking-wide text-muted">
        {t('place.saveThisPlace')}{' '}
        <AppText className="text-label-sm normal-case tracking-normal text-subtle">
          ({t('common.optional').toLowerCase()})
        </AppText>
      </AppText>
      <AppView className="flex-row flex-wrap gap-2.5">
        {OPTIONS.map((option) => {
          const isSelected = value === option.value;
          const isTaken = taken.includes(option.value);
          const optLabel = t(option.labelKey);
          return (
            <ChoiceChip
              key={option.value}
              label={optLabel}
              icon={option.icon}
              selected={isSelected}
              disabled={isTaken}
              accessibilityLabel={optLabel}
              onPress={() => onChange(isSelected ? null : option.value)}
            />
          );
        })}
      </AppView>
      {takenLabels ? (
        <AppText className="mt-2 text-label-xs text-subtle">
          {t('place.alreadySavedHint', { labels: takenLabels })}
        </AppText>
      ) : null}
      {value === 'other' && onChangeCustomName ? (
        <TextField
          variant="outlined"
          className="mt-3"
          value={customName}
          onChangeText={onChangeCustomName}
          placeholder={t('place.customNamePlaceholder')}
          maxLength={40}
          autoCapitalize="words"
          accessibilityLabel={t('place.customNamePlaceholder')}
        />
      ) : null}
    </AppView>
  );
}

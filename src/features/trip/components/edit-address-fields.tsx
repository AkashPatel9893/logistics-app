import { AppText, AppView, ChoiceChip, TextField, type IconName } from '@/components/ui';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import type { AddressLabel } from '@/types/api-models';

const CATEGORY_OPTIONS: readonly {
  value: AddressLabel;
  labelKey: TranslationKey;
  icon: IconName;
}[] = [
  { value: 'home', labelKey: 'place.categoryHome', icon: 'house.fill' },
  { value: 'work', labelKey: 'place.categoryShop', icon: 'storefront.fill' },
  { value: 'other', labelKey: 'place.categoryOther', icon: 'mappin' },
];

export interface EditAddressErrors {
  name?: string;
  address?: string;
  contactPhone?: string;
}

export interface EditAddressFieldsProps {
  label: AddressLabel;
  onChangeLabel: (value: AddressLabel) => void;
  name: string;
  onChangeName: (value: string) => void;
  address: string;
  onChangeAddress: (value: string) => void;
  houseNumber: string;
  onChangeHouseNumber: (value: string) => void;
  contactName: string;
  onChangeContactName: (value: string) => void;
  contactPhone: string;
  onChangeContactPhone: (value: string) => void;
  errors?: EditAddressErrors;
}

export function EditAddressFields({
  label,
  onChangeLabel,
  name,
  onChangeName,
  address,
  onChangeAddress,
  houseNumber,
  onChangeHouseNumber,
  contactName,
  onChangeContactName,
  contactPhone,
  onChangeContactPhone,
  errors,
}: EditAddressFieldsProps) {
  const { t } = useTranslation();
  return (
    <AppView>
      <AppText className="mb-2 text-label-xs font-semibold uppercase tracking-wide text-muted">
        {t('place.categoryType')}
      </AppText>
      <AppView className="mb-4 flex-row flex-wrap gap-2">
        {CATEGORY_OPTIONS.map((option) => {
          const optLabel = t(option.labelKey);
          return (
            <ChoiceChip
              key={option.value}
              label={optLabel}
              icon={option.icon}
              selected={label === option.value}
              accessibilityLabel={optLabel}
              onPress={() => onChangeLabel(option.value)}
            />
          );
        })}
      </AppView>

      <TextField
        variant="outlined"
        label={t('place.locationName')}
        value={name}
        onChangeText={onChangeName}
        placeholder={t('place.locationNamePlaceholder')}
        maxLength={40}
        autoCapitalize="words"
        error={errors?.name}
        className="mb-3"
      />
      <TextField
        variant="outlined"
        label={t('place.address')}
        value={address}
        onChangeText={onChangeAddress}
        placeholder={t('place.addressPlaceholder')}
        maxLength={255}
        error={errors?.address}
        className="mb-3"
      />
      <TextField
        variant="outlined"
        label={t('place.houseOptional')}
        value={houseNumber}
        onChangeText={onChangeHouseNumber}
        placeholder={t('place.flatPlaceholder')}
        maxLength={120}
        className="mb-3"
      />
      <TextField
        variant="outlined"
        label={t('place.contactName')}
        value={contactName}
        onChangeText={onChangeContactName}
        placeholder={t('place.contactNamePlaceholder')}
        maxLength={100}
        autoCapitalize="words"
        className="mb-3"
      />
      <TextField
        variant="outlined"
        label={t('place.contactMobile')}
        value={contactPhone}
        onChangeText={(text) => onChangeContactPhone(text.replace(/\D/g, '').slice(0, 10))}
        placeholder={t('place.contactMobilePlaceholder')}
        keyboardType="phone-pad"
        maxLength={10}
        error={errors?.contactPhone}
      />
    </AppView>
  );
}

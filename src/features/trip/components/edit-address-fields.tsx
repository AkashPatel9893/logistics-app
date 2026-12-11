import { AppText, AppView, ChoiceChip, TextField, type IconName } from '@/components/ui';
import type { AddressLabel } from '@/types/api-models';

const CATEGORY_OPTIONS: readonly { value: AddressLabel; label: string; icon: IconName }[] = [
  { value: 'home', label: 'Home', icon: 'house.fill' },
  { value: 'work', label: 'Shop', icon: 'storefront.fill' },
  { value: 'other', label: 'Other', icon: 'mappin' },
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
  return (
    <AppView>
      <AppText className="mb-2 text-label-xs font-semibold uppercase tracking-wide text-muted">
        Type
      </AppText>
      <AppView className="mb-4 flex-row flex-wrap gap-2">
        {CATEGORY_OPTIONS.map((option) => (
          <ChoiceChip
            key={option.value}
            label={option.label}
            icon={option.icon}
            selected={label === option.value}
            accessibilityLabel={`Category ${option.label}`}
            onPress={() => onChangeLabel(option.value)}
          />
        ))}
      </AppView>

      <TextField
        variant="outlined"
        label="Location name"
        value={name}
        onChangeText={onChangeName}
        placeholder="e.g. Home, Warehouse, Mom's house"
        maxLength={40}
        autoCapitalize="words"
        error={errors?.name}
        className="mb-3"
      />
      <TextField
        variant="outlined"
        label="Address"
        value={address}
        onChangeText={onChangeAddress}
        placeholder="Street, area, city"
        maxLength={255}
        error={errors?.address}
        className="mb-3"
      />
      <TextField
        variant="outlined"
        label="House / Apartment / Shop (optional)"
        value={houseNumber}
        onChangeText={onChangeHouseNumber}
        placeholder="Flat, floor or building name"
        maxLength={120}
        className="mb-3"
      />
      <TextField
        variant="outlined"
        label="Contact name"
        value={contactName}
        onChangeText={onChangeContactName}
        placeholder="Who to contact at this location"
        maxLength={100}
        autoCapitalize="words"
        className="mb-3"
      />
      <TextField
        variant="outlined"
        label="Contact mobile number"
        value={contactPhone}
        onChangeText={(text) => onChangeContactPhone(text.replace(/\D/g, '').slice(0, 10))}
        placeholder="10-digit mobile number"
        keyboardType="phone-pad"
        maxLength={10}
        error={errors?.contactPhone}
      />
    </AppView>
  );
}

import { AppText, AppView, ChoiceChip, TextField } from '@/components/ui';

import type { useContactDetailsForm } from '../hooks/use-contact-details-form';

export interface ContactDetailsFieldsProps {
  form: ReturnType<typeof useContactDetailsForm>;
  ownPhone?: string;
  ownName?: string;
}

export function ContactDetailsFields({ form, ownPhone, ownName }: ContactDetailsFieldsProps) {
  const usesOwnPhone = Boolean(ownPhone) && form.contactPhone === ownPhone;

  const heading = form.role === "Sender's" ? 'Sender' : 'Receiver';

  return (
    <>
      <AppView className="mb-2.5 flex-row flex-wrap items-center justify-between gap-2">
        <AppText className="text-label-sm font-semibold uppercase tracking-wide text-muted">
          {heading}
        </AppText>
        {ownPhone ? (
          <ChoiceChip
            label="Use my number"
            size="sm"
            selected={usesOwnPhone}
            icon={usesOwnPhone ? 'checkmark' : 'person.fill'}
            accessibilityRole="checkbox"
            accessibilityLabel={`Use my mobile number ${ownPhone}`}
            onPress={() => form.toggleOwnContact(ownName, ownPhone)}
          />
        ) : null}
      </AppView>
      <TextField
        variant="outlined"
        accessibilityLabel={`${form.role} name`}
        value={form.contactName}
        onChangeText={form.setContactName}
        placeholder="Full name"
        autoComplete="name"
        error={form.nameError}
        className="mb-3"
      />
      <TextField
        variant="outlined"
        accessibilityLabel={`${form.role} mobile number`}
        value={form.contactPhone}
        onChangeText={form.setContactPhone}
        placeholder="10-digit mobile number"
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={10}
        error={form.phoneError}
      />
    </>
  );
}

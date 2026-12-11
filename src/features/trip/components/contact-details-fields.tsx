import { useState } from 'react';

import { AppPressable, AppText, AppView, Icon, TextField } from '@/components/ui';
import { cn } from '@/utils/cn';

import type { useContactDetailsForm } from '../hooks/use-contact-details-form';
import { SavedContactsSheet, type SavedContactOption } from './saved-contacts-sheet';

export interface ContactDetailsFieldsProps {
  form: ReturnType<typeof useContactDetailsForm>;
  ownPhone?: string;
  ownName?: string;
  savedContacts?: readonly SavedContactOption[];
}

export function ContactDetailsFields({
  form,
  ownPhone,
  ownName,
  savedContacts = [],
}: ContactDetailsFieldsProps) {
  const [contactsOpen, setContactsOpen] = useState(false);
  const usesOwnPhone = Boolean(ownPhone) && form.contactPhone === ownPhone;
  const roleWord = form.role === "Sender's" ? 'Sender' : 'Receiver';

  return (
    <>
      <TextField
        variant="outlined"
        accessibilityLabel={`${form.role} name`}
        value={form.contactName}
        onChangeText={form.setContactName}
        placeholder={`${form.role} Name`}
        autoComplete="name"
        error={form.nameError}
        className="mb-3"
        trailing={
          <AppPressable
            onPress={() => setContactsOpen(true)}
            hitSlop={8}
            pressScale={0.92}
            accessibilityRole="button"
            accessibilityLabel={`Choose ${roleWord.toLowerCase()} from saved contacts`}
            className="size-9 items-center justify-center rounded-xl bg-brand-soft active:opacity-80"
          >
            <Icon name="person.2.fill" size={17} tone="brand" />
          </AppPressable>
        }
      />
      <TextField
        variant="outlined"
        accessibilityLabel={`${form.role} mobile number`}
        value={form.contactPhone}
        onChangeText={form.setContactPhone}
        placeholder={`${form.role} Mobile number`}
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={10}
        error={form.phoneError}
      />
      {ownPhone ? (
        <AppPressable
          onPress={() => form.toggleOwnContact(ownName, ownPhone)}
          hitSlop={6}
          pressScale={0.99}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: usesOwnPhone }}
          accessibilityLabel={`Use my mobile number ${ownPhone}`}
          className="mt-3 flex-row items-center gap-2.5 py-1"
        >
          <AppView
            center
            className={cn(
              'size-5 shrink-0 rounded-md border-2',
              usesOwnPhone ? 'border-brand bg-brand' : 'border-border-strong bg-surface',
            )}
          >
            {usesOwnPhone ? <Icon name="checkmark" size={12} tone="brand-foreground" /> : null}
          </AppView>
          <AppText className="flex-1 text-label-sm text-foreground">
            Use my mobile number :{' '}
            <AppText className="text-label-sm font-bold tabular-nums text-foreground">
              {ownPhone}
            </AppText>
          </AppText>
        </AppPressable>
      ) : null}

      <SavedContactsSheet
        visible={contactsOpen}
        roleLabel={roleWord}
        contacts={savedContacts}
        onSelect={(contact) => {
          form.setContactName(contact.name);
          form.setContactPhone(contact.phone);
        }}
        onClose={() => setContactsOpen(false)}
      />
    </>
  );
}

import { useState } from 'react';

import { AppPressable, AppText, AppView, Icon, TextField } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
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
  const { t } = useTranslation();
  const [contactsOpen, setContactsOpen] = useState(false);
  const usesOwnPhone = Boolean(ownPhone) && form.contactPhone === ownPhone;
  const isSender = form.role === "Sender's";
  const namePlaceholder = isSender ? t('place.senderName') : t('place.receiverName');
  const mobilePlaceholder = isSender ? t('place.senderMobile') : t('place.receiverMobile');
  const chooseContactTitle = isSender
    ? t('place.chooseSenderContact')
    : t('place.chooseReceiverContact');

  return (
    <>
      <TextField
        variant="outlined"
        accessibilityLabel={namePlaceholder}
        value={form.contactName}
        onChangeText={form.setContactName}
        placeholder={namePlaceholder}
        autoComplete="name"
        error={form.nameError}
        className="mb-3"
        trailing={
          <AppPressable
            onPress={() => setContactsOpen(true)}
            hitSlop={8}
            pressScale={0.92}
            accessibilityRole="button"
            accessibilityLabel={chooseContactTitle}
            className="size-9 items-center justify-center rounded-xl bg-brand-soft active:opacity-80"
          >
            <Icon name="person.2.fill" size={17} tone="brand" />
          </AppPressable>
        }
      />
      <TextField
        variant="outlined"
        accessibilityLabel={mobilePlaceholder}
        value={form.contactPhone}
        onChangeText={form.setContactPhone}
        placeholder={mobilePlaceholder}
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
          accessibilityLabel={`${t('place.useMyMobile')}${ownPhone}`}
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
            {t('place.useMyMobile')}
            <AppText className="text-label-sm font-bold tabular-nums text-foreground">
              {ownPhone}
            </AppText>
          </AppText>
        </AppPressable>
      ) : null}

      <SavedContactsSheet
        visible={contactsOpen}
        title={chooseContactTitle}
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

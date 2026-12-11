import { AppPressable, AppText, AppView, Icon, TextField } from '@/components/ui';
import { cn } from '@/utils/cn';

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
      <AppView className="mb-2.5 flex-row items-center justify-between">
        <AppText className="text-label-sm font-semibold uppercase tracking-wide text-muted">
          {heading}
        </AppText>
        {ownPhone ? (
          <AppPressable
            onPress={() => form.toggleOwnContact(ownName, ownPhone)}
            hitSlop={8}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: usesOwnPhone }}
            accessibilityLabel={`Use my mobile number ${ownPhone}`}
            className={cn(
              'flex-row items-center gap-1.5 rounded-full border px-3 py-1.5',
              usesOwnPhone ? 'border-brand bg-brand-soft' : 'border-border bg-surface',
            )}
          >
            <Icon
              name={usesOwnPhone ? 'checkmark' : 'person.fill'}
              size={12}
              tone={usesOwnPhone ? 'brand-strong' : 'foreground'}
            />
            <AppText
              className={cn(
                'text-label-sm font-semibold',
                usesOwnPhone ? 'text-brand-strong' : 'text-foreground',
              )}
            >
              Use my number
            </AppText>
          </AppPressable>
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

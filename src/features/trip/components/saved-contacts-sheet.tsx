import { BookingSheet } from '@/components/feedback/booking-sheet';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';

export interface SavedContactOption {
  key: string;
  name: string;
  phone: string;
  subtitle?: string;
}

export interface SavedContactsSheetProps {
  visible: boolean;
  roleLabel: string;
  contacts: readonly SavedContactOption[];
  onSelect: (contact: SavedContactOption) => void;
  onClose: () => void;
}

/** Quick picker of the customer's own number plus saved and recent sender/receiver contacts. */
export function SavedContactsSheet({
  visible,
  roleLabel,
  contacts,
  onSelect,
  onClose,
}: SavedContactsSheetProps) {
  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      title={`Choose ${roleLabel.toLowerCase()} contact`}
      subtitle="Pick from your saved & recent contacts"
    >
      {contacts.length === 0 ? (
        <AppView className="items-center py-6">
          <AppView center className="mb-3 size-12 rounded-full bg-brand-soft">
            <Icon name="person.2.fill" size={22} tone="brand" />
          </AppView>
          <AppText className="text-center text-label-md font-semibold text-foreground">
            No saved contacts yet
          </AppText>
          <AppText className="mt-1 text-center text-paragraph-sm text-muted">
            Contacts you use on bookings and saved addresses will appear here for one-tap fill.
          </AppText>
        </AppView>
      ) : (
        <AppView className="pb-2">
          {contacts.map((contact, index) => (
            <AppPressable
              key={contact.key}
              onPress={() => {
                onSelect(contact);
                onClose();
              }}
              accessibilityRole="button"
              accessibilityLabel={`${contact.name}, ${contact.phone}`}
              className={`flex-row items-center py-3.5 active:opacity-75 ${index > 0 ? 'border-t border-divider' : ''}`}
            >
              <AppView center className="mr-3 size-10 shrink-0 rounded-full bg-brand-soft">
                <AppText className="text-label-md font-bold text-brand-strong">
                  {contact.name.trim().charAt(0).toUpperCase() || '?'}
                </AppText>
              </AppView>
              <AppView className="flex-1 pr-3">
                <AppText numberOfLines={1} className="text-label-md font-semibold text-foreground">
                  {contact.name}
                </AppText>
                <AppText numberOfLines={1} className="mt-0.5 text-label-sm tabular-nums text-muted">
                  {contact.subtitle ? `${contact.phone} · ${contact.subtitle}` : contact.phone}
                </AppText>
              </AppView>
              <Icon name="chevron.right" size={16} tone="brand" />
            </AppPressable>
          ))}
        </AppView>
      )}
    </BookingSheet>
  );
}

import { useState } from 'react';

import { getErrorMessage } from '@/utils/error';
import { distanceKm, type GeoPoint } from '@/utils/geo';
import { Alert } from '@/services/native/native';
import { goBack, useRouter } from '@/services/navigation';
import type { AddressLabel } from '@/types/api-models';
import {
  useCreateSavedContact,
  useSaveAddress,
  useSaveAddressContact,
  useSavedAddresses,
  useSavedContacts,
  useUpdateAddress,
} from '@/features/trip/api/use-address-queries';
import { useAuthStore, useTripStore, type TripDraft } from '@/store';

import type { EditAddressErrors } from '../components/edit-address-fields';
import type { SaveAsLabel } from '../components/save-as-chips';
import type { SavedContactOption } from '../components/saved-contacts-sheet';
import { loadLocalRecentAddresses } from '../recent-addresses';
import { reverseGeocodePlace } from '@/services/location/geocoding';
import { mapPickerHref, type ActivePickerMode } from '@/services/navigation/map-picker-route';
import { alertNotServiceable, isServiceable } from '@/services/location/serviceability';
import { useContactDetailsForm } from './use-contact-details-form';
import {
  PINNED_FALLBACK_LABEL,
  readSlot,
  toLocalPhone,
  type SlotState,
} from './use-select-location-map';

const SAME_PLACE_KM = 0.1;

function contactTypeSubtitle(label: string | null): string {
  switch (label?.toUpperCase()) {
    case 'SENDER':
      return 'Saved sender';
    case 'RECEIVER':
      return 'Saved receiver';
    case 'EMERGENCY':
      return 'Emergency contact';
    default:
      return 'Saved contact';
  }
}

interface UseMapLocationDetailsFormOptions {
  picker: ActivePickerMode;
  kind: 'pickup' | 'drop';
  isPickup: boolean;
  stopIndex?: number;
  stopKind: 'pickup' | 'drop' | 'stop';
  slot: SlotState;
  draft: TripDraft;
  isRegionCommitted: (region: GeoPoint) => boolean;
  saveLocation: (region: GeoPoint, place: { label: string; address: string }) => void;
  /** Where a pickup goes back to once confirmed (from the route, kept across in-page steps). */
  returnTo?: 'home' | 'add-stops';
}

export function useMapLocationDetailsForm({
  picker,
  kind,
  isPickup,
  stopIndex,
  stopKind,
  slot,
  draft,
  isRegionCommitted,
  saveLocation,
  returnTo,
}: UseMapLocationDetailsFormOptions) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { data: addresses } = useSavedAddresses();
  const { data: serverContacts = [] } = useSavedContacts();
  const savedAddress =
    picker.mode === 'confirm' ? addresses?.find((a) => a.id === picker.addressId) : undefined;
  const updateAddress = useUpdateAddress();
  const saveContact = useSaveAddressContact();
  const saveAddress = useSaveAddress();
  const createContact = useCreateSavedContact();

  const [saveAs, setSaveAs] = useState<SaveAsLabel | null>(null);
  const [customName, setCustomName] = useState('');
  const takenLabels: SaveAsLabel[] = [
    ...(addresses?.some((a) => a.label === 'home') ? (['home'] as const) : []),
    ...(addresses?.some((a) => a.label === 'work') ? (['shop'] as const) : []),
  ];

  const editingAddress =
    picker.mode === 'edit' ? addresses?.find((a) => a.id === picker.addressId) : undefined;
  const [editLabel, setEditLabel] = useState<AddressLabel>(
    editingAddress?.label && editingAddress.label !== 'recent' ? editingAddress.label : 'other',
  );
  const [editName, setEditName] = useState(
    picker.mode === 'edit' ? (editingAddress?.name ?? picker.name) : '',
  );
  const [editAddress, setEditAddress] = useState(
    picker.mode === 'edit' ? (editingAddress?.address ?? picker.address) : '',
  );
  const [editHouseNumber, setEditHouseNumber] = useState(
    editingAddress?.contact?.houseNumber ?? '',
  );
  const [editContactName, setEditContactName] = useState(editingAddress?.contact?.name ?? '');
  const [editContactPhone, setEditContactPhone] = useState(
    toLocalPhone(editingAddress?.contact?.phone) ?? '',
  );
  const [editErrors, setEditErrors] = useState<EditAddressErrors>({});
  const [hydratedEditId, setHydratedEditId] = useState<string | null>(
    editingAddress ? editingAddress.id : null,
  );

  if (editingAddress && hydratedEditId !== editingAddress.id) {
    setHydratedEditId(editingAddress.id);
    if (editingAddress.label !== 'recent') setEditLabel(editingAddress.label);
    setEditName(editingAddress.name);
    setEditAddress(editingAddress.address);
    setEditHouseNumber(editingAddress.contact?.houseNumber ?? '');
    setEditContactName(editingAddress.contact?.name ?? '');
    setEditContactPhone(toLocalPhone(editingAddress.contact?.phone) ?? '');
  }

  const ownContact = isPickup ? user : null;
  const [houseNumber, setHouseNumber] = useState(
    slot.details?.houseNumber ?? savedAddress?.contact?.houseNumber ?? '',
  );
  const [instruction, setInstruction] = useState(slot.details?.instruction ?? '');
  const contactForm = useContactDetailsForm(kind, {
    contactName: slot.details?.contactName ?? savedAddress?.contact?.name ?? ownContact?.name,
    contactPhone: toLocalPhone(
      slot.details?.contactPhone ?? savedAddress?.contact?.phone ?? ownContact?.phone,
    ),
  });

  const [isSaving, setIsSaving] = useState(false);

  /**
   * Refill the fields from the slot as it is now in the draft (and its saved address, if any).
   * The fields are seeded once when the page opens; a place chosen later from the list sheet
   * calls this so its saved contact shows.
   */
  const refillFromSlot = (addressId?: string) => {
    const now = readSlot(useTripStore.getState().draft, isPickup, stopIndex);
    const saved = addressId ? addresses?.find((a) => a.id === addressId) : undefined;
    setHouseNumber(now.details?.houseNumber ?? saved?.contact?.houseNumber ?? '');
    setInstruction(now.details?.instruction ?? '');
    contactForm.setContactName(
      now.details?.contactName ?? saved?.contact?.name ?? ownContact?.name ?? '',
    );
    contactForm.setContactPhone(
      toLocalPhone(now.details?.contactPhone ?? saved?.contact?.phone ?? ownContact?.phone) ?? '',
    );
  };

  const fillOwnContact = () => {
    if (user?.name) contactForm.setContactName(user.name);
    if (user?.phone) contactForm.setContactPhone(toLocalPhone(user.phone) ?? '');
  };

  const handleSaveEdit = (region: GeoPoint, hasMovedPin = false) => {
    if (updateAddress.isPending || picker.mode !== 'edit') return;
    const nextErrors: EditAddressErrors = {};
    if (editName.trim().length === 0) nextErrors.name = 'Enter a name for this location.';
    if (editAddress.trim().length === 0) nextErrors.address = 'Enter the street address.';
    const phoneDigits = editContactPhone.replace(/\D/g, '');
    if (phoneDigits.length > 0 && phoneDigits.length !== 10) {
      nextErrors.contactPhone = 'Enter a valid 10-digit mobile number.';
    }
    setEditErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    updateAddress.mutate(
      {
        id: picker.addressId,
        label: editLabel,
        name: editName.trim(),
        address: editAddress.trim(),
        houseNumber: editHouseNumber.trim(),
        contactName: editContactName.trim() || undefined,
        contactPhone: phoneDigits.length === 10 ? phoneDigits : undefined,
        location: hasMovedPin ? region : undefined,
      },
      {
        onSuccess: () => goBack(router),
        onError: (error) => Alert.alert('Could not save address', getErrorMessage(error)),
      },
    );
  };

  const navigateAfterConfirm = () => {
    if (stopIndex !== undefined) {
      router.dismissTo('/add-stops');
      return;
    }
    if (isPickup && returnTo === 'home') {
      router.dismissTo('/home');
      return;
    }
    if (isPickup && returnTo === 'add-stops') {
      router.dismissTo('/add-stops');
      return;
    }
    if (isPickup) {
      const now = useTripStore.getState().draft;
      if (now.dropRegion && now.dropDetails) router.replace('/trip-confirmation');
      else goBack(router);
      return;
    }
    if (!useTripStore.getState().draft.pickupRegion) {
      router.replace(mapPickerHref({ mode: 'confirm', kind: 'pickup' }));
      return;
    }
    router.replace('/trip-confirmation');
  };

  const handleSaveDetails = async (region: GeoPoint) => {
    if (isSaving) return;
    const details = contactForm.submit();
    if (!details) return;

    const otherEnd = isPickup ? draft.dropRegion : draft.pickupRegion;
    if (stopIndex === undefined && otherEnd && distanceKm(otherEnd, region) < SAME_PLACE_KM) {
      Alert.alert(
        'Pickup and drop are the same place',
        `Tap or move the map to choose a different spot for where the ${isPickup ? 'parcel is collected' : 'parcel should go'}.`,
      );
      return;
    }

    setIsSaving(true);
    try {
      if (!isRegionCommitted(region)) {
        if (!(await isServiceable(region))) {
          alertNotServiceable(stopKind);
          return;
        }
        saveLocation(
          region,
          await reverseGeocodePlace(region, slot.label || PINNED_FALLBACK_LABEL),
        );
      }

      const trip = useTripStore.getState();
      const stopDetails = {
        houseNumber: houseNumber.trim(),
        ...details,
        instruction: instruction.trim(),
      };
      if (stopIndex !== undefined) trip.setStopDetails(stopIndex, stopDetails);
      else if (isPickup) trip.setPickupDetails(stopDetails);
      else trip.setDropDetails(stopDetails);

      if (savedAddress) {
        saveContact.mutate({
          id: savedAddress.id,
          name: details.contactName,
          phone: details.contactPhone,
          houseNumber: stopDetails.houseNumber,
        });
      } else if (saveAs) {
        const label =
          readSlot(useTripStore.getState().draft, isPickup, stopIndex).label ||
          PINNED_FALLBACK_LABEL;
        saveAddress.mutate({
          name: label,
          address: label,
          location: region,
          label: saveAs,
          houseNumber: stopDetails.houseNumber,
          customName: saveAs === 'other' ? customName.trim() || undefined : undefined,
          contact: {
            name: details.contactName,
            phone: details.contactPhone,
            houseNumber: stopDetails.houseNumber,
          },
        });
      }

      const enteredLocal = toLocalPhone(details.contactPhone);
      const ownLocal = toLocalPhone(user?.phone);
      const alreadySavedContact =
        !enteredLocal ||
        enteredLocal === ownLocal ||
        serverContacts.some((contact) => toLocalPhone(contact.phone) === enteredLocal);
      if (!alreadySavedContact) {
        createContact.mutate(
          {
            name: details.contactName,
            phone: details.contactPhone,
            contactType: isPickup ? 'SENDER' : 'RECEIVER',
          },
          { onError: () => undefined },
        );
      }

      navigateAfterConfirm();
    } catch (error) {
      Alert.alert('Could not save location', getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const savedContacts: SavedContactOption[] = (() => {
    const seen = new Set<string>();
    const out: SavedContactOption[] = [];
    const push = (
      name: string | null | undefined,
      phone: string | null | undefined,
      sub?: string,
    ) => {
      const local = toLocalPhone(phone);
      const cleanName = name?.trim();
      if (!local || !cleanName || seen.has(local)) return;
      seen.add(local);
      out.push({ key: local, name: cleanName, phone: local, subtitle: sub });
    };
    push(user?.name, user?.phone, 'My number');
    for (const contact of serverContacts) {
      push(contact.name, contact.phone, contactTypeSubtitle(contact.label));
    }
    for (const addr of addresses ?? []) {
      push(addr.contact?.name, addr.contact?.phone, addr.name);
    }
    for (const recent of loadLocalRecentAddresses()) {
      push(recent.contactName, recent.contactPhone, recent.name);
    }
    return out;
  })();

  const onChangeEditName = (value: string) => {
    setEditName(value);
    setEditErrors((prev) => (prev.name ? { ...prev, name: undefined } : prev));
  };

  const onChangeEditAddress = (value: string) => {
    setEditAddress(value);
    setEditErrors((prev) => (prev.address ? { ...prev, address: undefined } : prev));
  };

  const onChangeEditContactPhone = (value: string) => {
    setEditContactPhone(value);
    setEditErrors((prev) => (prev.contactPhone ? { ...prev, contactPhone: undefined } : prev));
  };

  const editFormFields = {
    label: editLabel,
    onChangeLabel: setEditLabel,
    name: editName,
    onChangeName: onChangeEditName,
    address: editAddress,
    onChangeAddress: onChangeEditAddress,
    houseNumber: editHouseNumber,
    onChangeHouseNumber: setEditHouseNumber,
    contactName: editContactName,
    onChangeContactName: setEditContactName,
    contactPhone: editContactPhone,
    onChangeContactPhone: onChangeEditContactPhone,
    errors: editErrors,
    isSaving: updateAddress.isPending,
  };

  return {
    refillFromSlot,
    houseNumber,
    setHouseNumber,
    instruction,
    setInstruction,
    contactForm,
    savedAddress,
    savedContacts,
    ownPhone: user?.phone,
    ownName: user?.name,
    saveAs,
    setSaveAs,
    customName,
    setCustomName,
    takenLabels,
    editFormFields,
    setEditAddress: onChangeEditAddress,
    isSaving,
    fillOwnContact,
    handleSaveEdit,
    handleSaveDetails,
  };
}

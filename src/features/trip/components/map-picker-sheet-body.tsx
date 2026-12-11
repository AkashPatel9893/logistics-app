import { TextField } from '@/components/ui';
import type { AddressLabel } from '@/types/api-models';

import type { useContactDetailsForm } from '../hooks/use-contact-details-form';
import {
  PINNED_FALLBACK_LABEL,
  toLocalPhone,
  type PickerStep,
} from '../hooks/use-select-location-map';
import type { MapPickerMode } from '@/services/navigation/map-picker-route';
import { ContactDetailsFields } from './contact-details-fields';
import { EditAddressFields, type EditAddressErrors } from './edit-address-fields';
import { LocationDetailsPanel } from './location-details-panel';
import { PinStepPanel } from './pin-step-panel';
import { SaveAsChips, type SaveAsLabel } from './save-as-chips';
import type { SavedContactOption } from './saved-contacts-sheet';

export interface MapPickerPinProps {
  hasPermission: boolean | null;
  isConfirming: boolean;
  onConfirm: () => void;
  address: { label: string; address: string } | null;
  isFindingAddress: boolean;
}

export interface MapPickerPlaceProps {
  label: string;
  address: string;
  onChangeLocation: () => void;
}

export interface MapPickerEditFormProps {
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
  isSaving?: boolean;
  onSave: () => void;
}

export interface MapPickerDetailsFormProps {
  showHouseNumber: boolean;
  houseNumber: string;
  onChangeHouseNumber: (value: string) => void;
  instruction: string;
  onChangeInstruction: (value: string) => void;
  contactForm: ReturnType<typeof useContactDetailsForm>;
  savedContacts?: readonly SavedContactOption[];
  ownPhone?: string | null;
  ownName?: string | null;
  hasSavedAddress: boolean;
  saveAs: SaveAsLabel | null;
  onChangeSaveAs: (value: SaveAsLabel | null) => void;
  takenLabels: SaveAsLabel[];
  customName: string;
  onChangeCustomName: (value: string) => void;
  isSaving?: boolean;
  onSave: () => void;
}

export interface MapPickerSheetBodyProps {
  step: PickerStep;
  mode: MapPickerMode['mode'];
  kind: 'pickup' | 'drop';
  bottomInset: number;
  /** Caps the details form's scroll height (set while the keyboard is up). */
  scrollMaxHeight?: number;
  pin: MapPickerPinProps;
  place: MapPickerPlaceProps;
  editForm: MapPickerEditFormProps;
  detailsForm: MapPickerDetailsFormProps;
}

export function MapPickerSheetBody({
  step,
  mode,
  kind,
  bottomInset,
  scrollMaxHeight,
  pin,
  place,
  editForm,
  detailsForm,
}: MapPickerSheetBodyProps) {
  if (step === 'pin') {
    return (
      <PinStepPanel
        isPermissionDenied={pin.hasPermission === false}
        isConfirming={pin.isConfirming}
        onConfirm={pin.onConfirm}
        address={pin.address}
        isFindingAddress={pin.isFindingAddress}
        bottomInset={bottomInset}
      />
    );
  }

  if (mode === 'edit') {
    return (
      <LocationDetailsPanel
        title="Edit saved address"
        hideHeading
        submitLabel="Save changes"
        loading={editForm.isSaving}
        onSubmit={editForm.onSave}
        bottomInset={bottomInset}
        scrollMaxHeight={scrollMaxHeight}
      >
        <EditAddressFields
          label={editForm.label}
          onChangeLabel={editForm.onChangeLabel}
          name={editForm.name}
          onChangeName={editForm.onChangeName}
          address={editForm.address}
          onChangeAddress={editForm.onChangeAddress}
          houseNumber={editForm.houseNumber}
          onChangeHouseNumber={editForm.onChangeHouseNumber}
          contactName={editForm.contactName}
          onChangeContactName={editForm.onChangeContactName}
          contactPhone={editForm.contactPhone}
          onChangeContactPhone={editForm.onChangeContactPhone}
          errors={editForm.errors}
        />
      </LocationDetailsPanel>
    );
  }

  return (
    <LocationDetailsPanel
      title={place.label || PINNED_FALLBACK_LABEL}
      hideHeading
      stop={kind}
      submitLabel="Confirm and Proceed"
      loading={detailsForm.isSaving}
      onSubmit={detailsForm.onSave}
      bottomInset={bottomInset}
      scrollMaxHeight={scrollMaxHeight}
    >
      {detailsForm.showHouseNumber ? (
        <TextField
          variant="outlined"
          value={detailsForm.houseNumber}
          onChangeText={detailsForm.onChangeHouseNumber}
          placeholder="House / Apartment / Shop (optional)"
          accessibilityLabel="House, apartment or shop (optional)"
          className="mb-3"
        />
      ) : null}
      <ContactDetailsFields
        form={detailsForm.contactForm}
        ownPhone={toLocalPhone(detailsForm.ownPhone)}
        ownName={detailsForm.ownName ?? undefined}
        savedContacts={detailsForm.savedContacts}
      />
      <TextField
        variant="outlined"
        value={detailsForm.instruction}
        onChangeText={detailsForm.onChangeInstruction}
        placeholder="Note for the driver (optional), e.g. call at gate"
        accessibilityLabel="Instructions for the driver (optional)"
        maxLength={1000}
        className="mt-3"
      />
      {detailsForm.hasSavedAddress ? null : (
        <SaveAsChips
          value={detailsForm.saveAs}
          onChange={detailsForm.onChangeSaveAs}
          taken={detailsForm.takenLabels}
          customName={detailsForm.customName}
          onChangeCustomName={detailsForm.onChangeCustomName}
        />
      )}
    </LocationDetailsPanel>
  );
}

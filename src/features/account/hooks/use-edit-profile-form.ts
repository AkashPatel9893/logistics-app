import { useState } from 'react';

import { getSelectedLanguage, translate } from '@/lib/i18n';
import { ApiError, getErrorMessage } from '@/utils/error';
import { isValidGstin, normalizeGstin } from '@/utils/gstin';
import { goBack, useRouter } from '@/services/navigation';
import { useProfileQuery, useUpdateProfile, useUpdateProfileName } from '@/features/auth';
import { useAuthStore } from '@/store';

export function useEditProfileForm() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { data: currentUser } = useProfileQuery();
  const updateName = useUpdateProfileName();
  const updateProfile = useUpdateProfile();
  const [draftName, setDraftName] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string>();
  const [draftGstin, setDraftGstin] = useState<string | null>(null);
  const [gstinError, setGstinError] = useState<string>();

  const savedName = currentUser?.name ?? user?.name ?? '';
  const name = draftName ?? savedName;
  const isNameChanged = name.trim() !== savedName.trim();
  const phone = currentUser?.phone ?? user?.phone ?? '';

  const savedGstin = (currentUser?.gstin ?? user?.gstin ?? '').trim().toUpperCase();
  const gstin = draftGstin ?? savedGstin;
  const isGstinChanged = gstin.trim().toUpperCase() !== savedGstin;

  const handleNameChange = (value: string) => {
    setDraftName(value);
    setNameError(undefined);
  };

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError(translate(getSelectedLanguage(), 'profile.enterNameError'));
      return;
    }
    updateName.mutate(trimmed, {
      onSuccess: () => goBack(router),
      onError: (error) => setNameError(getErrorMessage(error)),
    });
  };

  const handleGstinChange = (value: string) => {
    setDraftGstin(normalizeGstin(value));
    setGstinError(undefined);
  };

  const submitGstin = (nextGstin: string | null) => {
    const lang = getSelectedLanguage();
    const displayName = savedName.trim() || name.trim();
    if (!displayName) {
      setGstinError(translate(lang, 'profile.enterNameError'));
      return;
    }
    updateProfile.mutate(
      { name: displayName, gstin: nextGstin },
      {
        onSuccess: () => {
          setDraftGstin(null);
          setGstinError(undefined);
        },
        onError: (error) => {
          if (error instanceof ApiError && error.code === 'INVALID_GSTIN') {
            setGstinError(translate(lang, 'gstin.invalidError'));
            return;
          }
          setGstinError(getErrorMessage(error));
        },
      },
    );
  };

  const handleSaveGstin = () => {
    const normalized = gstin.trim().toUpperCase();
    if (normalized && !isValidGstin(normalized)) {
      setGstinError(translate(getSelectedLanguage(), 'gstin.invalidError'));
      return;
    }
    submitGstin(normalized || null);
  };

  const handleClearGstin = () => {
    setGstinError(undefined);
    submitGstin(null);
  };

  return {
    name,
    phone,
    nameError,
    isNameChanged,
    isSaving: updateName.isPending,
    gstin,
    savedGstin,
    gstinError,
    isGstinChanged,
    isSavingGstin: updateProfile.isPending,
    handleNameChange,
    handleSave,
    handleGstinChange,
    handleSaveGstin,
    handleClearGstin,
    navigateBack: () => goBack(router),
  };
}

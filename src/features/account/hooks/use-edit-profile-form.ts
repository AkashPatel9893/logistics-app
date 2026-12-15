import { useState } from 'react';

import { getSelectedLanguage, translate } from '@/lib/i18n';
import { getErrorMessage } from '@/utils/error';
import { goBack, useRouter } from '@/services/navigation';
import { useProfileQuery, useUpdateProfileName } from '@/features/auth';
import { useAuthStore } from '@/store';

export function useEditProfileForm() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const { data: currentUser } = useProfileQuery();
  const updateName = useUpdateProfileName();
  const [draftName, setDraftName] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string>();

  const savedName = currentUser?.name ?? user?.name ?? '';
  const name = draftName ?? savedName;
  const isNameChanged = name.trim() !== savedName.trim();
  const phone = currentUser?.phone ?? user?.phone ?? '';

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

  return {
    name,
    phone,
    nameError,
    isNameChanged,
    isSaving: updateName.isPending,
    handleNameChange,
    handleSave,
    navigateBack: () => goBack(router),
  };
}

import { useState } from 'react';

import { getErrorMessage } from '@/utils/error';
import { Alert } from '@/services/native/native';
import { useRouter } from '@/services/navigation';
import { STORAGE_KEYS, useStorageBoolean } from '@/services/storage';
import { useUpdateProfile } from '@/features/auth/api/use-auth-queries';
import { logOut, useAuthStore } from '@/store';

import type { ReferralCodeError } from '@/services/api/auth';

import { profileCreationSchema } from '../schema';

type FieldErrors = { name?: string; phone?: string };

/** Codes are letters and digits (the backend allows up to 16). */
const REFERRAL_CODE_MAX = 16;

const REFERRAL_ERROR_COPY: Record<ReferralCodeError, string> = {
  REFERRAL_CODE_INVALID:
    "We couldn't find that code, so it wasn't linked. Your account is ready to use.",
  REFERRAL_SELF: "You can't use your own referral code. Your account is ready to use.",
  REFERRAL_TOO_LATE:
    'A referral code can only be added when you first sign up. Your account is ready to use.',
  OTHER: "We couldn't add the referral code. Your account is ready to use.",
};

export function useOnboardingForm() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  const [name, setName] = useState(user?.name ?? '');
  const phone = (user?.phone ?? '').replace(/\D/g, '').slice(-10);
  const [validationErrors, setValidationErrors] = useState<FieldErrors>({});
  const [referralCode, setReferralCode] = useState('');
  const [showReferral, setShowReferral] = useState(false);
  // Ticked on the phone screen ("I agree to Ryno's Terms & Conditions", 18+ is their first point).
  const [termsAgreed = false, setTermsAgreed] = useStorageBoolean(STORAGE_KEYS.TERMS_AGREED);
  const isAdultConfirmed = termsAgreed;

  const updateProfile = useUpdateProfile();

  const handleNameChange = (text: string) => {
    setValidationErrors((prev) => ({ ...prev, name: undefined }));
    setName(text);
  };

  const handleSubmit = () => {
    if (updateProfile.isPending || !isAdultConfirmed) return;
    const result = profileCreationSchema.safeParse({ name, phone, usageType: 'personal' });
    if (!result.success) {
      const errors: FieldErrors = {};
      for (const issue of result.error.issues) {
        if (issue.path[0] === 'name') errors.name = issue.message;
        if (issue.path[0] === 'phone') errors.phone = issue.message;
      }
      setValidationErrors(errors);
      return;
    }
    updateProfile.mutate(
      { ...result.data, ageConfirmed: true, referralCode: referralCode || undefined },
      {
        onSuccess: ({ referral }) => {
          router.replace('/home');
          if (referral && !referral.applied) {
            Alert.alert('Referral code not added', REFERRAL_ERROR_COPY[referral.error]);
          }
        },
        onError: (error) => Alert.alert('Could not save profile', getErrorMessage(error)),
      },
    );
  };

  const handleSignOut = () => {
    Alert.alert('Switch Account', 'Are you sure you want to go back and use a different account?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Switch Account',
        style: 'destructive',
        onPress: () => {
          logOut();
          router.replace('/');
        },
      },
    ]);
  };

  return {
    name,
    phone,
    isLoading: updateProfile.isPending,
    isAdultConfirmed,
    toggleAdultConfirmed: () => setTermsAgreed(!termsAgreed),
    isFormValid: name.trim().length >= 2 && phone.trim().length >= 10 && isAdultConfirmed,
    validationErrors,
    referralCode,
    showReferral,
    openReferral: () => setShowReferral(true),
    handleReferralChange: (text: string) =>
      setReferralCode(
        text
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, REFERRAL_CODE_MAX),
      ),
    handleNameChange,
    handleSubmit,
    handleSignOut,
  };
}

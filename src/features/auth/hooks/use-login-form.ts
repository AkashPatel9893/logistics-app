import { useState } from 'react';

import { useSendOtp } from '@/features/auth/api/use-auth-queries';
import { useAppRules } from '@/features/trip';
import { useRouter } from '@/services/navigation';
import { STORAGE_KEYS, useStorageBoolean, useStorageString } from '@/services/storage';
import { toApiError } from '@/utils/error';

import { formatRetryWait, getRetryAfterSeconds, resolveOtpLength } from '../otp-helpers';
import { phoneLoginSchema } from '../schema';

export function useLoginForm() {
  const router = useRouter();
  const appRules = useAppRules();
  const otpLength = resolveOtpLength(appRules.otpLength);

  const [cachedPhone, setCachedPhone] = useStorageString(STORAGE_KEYS.CACHED_PHONE);
  const [phone, setPhone] = useState(() => cachedPhone ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);
  // Remembered so onboarding can send the backend's 18+ confirmation (the terms' first point).
  const [termsAgreed = false, setTermsAgreed] = useStorageBoolean(STORAGE_KEYS.TERMS_AGREED);

  const sendOtp = useSendOtp();
  const isPhoneValid = phoneLoginSchema.safeParse({ phone }).success;
  const formatError =
    phone.length === 10 && !isPhoneValid
      ? 'Enter a valid 10-digit mobile number starting with 6–9'
      : null;

  const handlePhoneChange = (text: string) => {
    setValidationError(null);
    const digits = text.replace(/\D/g, '');
    const normalized =
      digits.length > 10 && digits.startsWith('91')
        ? digits.slice(2, 12)
        : digits.length > 10 && digits.startsWith('0')
          ? digits.slice(1, 11)
          : digits.slice(0, 10);
    setPhone(normalized);
  };

  const handleContinue = () => {
    if (sendOtp.isPending || !termsAgreed) return;
    const parsed = phoneLoginSchema.safeParse({ phone });
    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Enter a valid 10-digit mobile number');
      return;
    }
    const cleanPhone = parsed.data.phone;
    setCachedPhone(cleanPhone);
    sendOtp.mutate(
      { phone: cleanPhone, otpLength },
      {
        onSuccess: (challenge) =>
          router.push({
            pathname: '/otp',
            params: {
              phone: cleanPhone,
              otpLength: String(resolveOtpLength(challenge.otpLength, otpLength)),
              resendIn: String(challenge.resendInSeconds),
            },
          }),
        onError: (error) => {
          const apiErr = toApiError(error);
          const retryAfter = getRetryAfterSeconds(apiErr);
          if (apiErr.status === 429 || retryAfter !== null) {
            setValidationError(
              retryAfter !== null
                ? `Too many OTP requests. Please wait ${formatRetryWait(retryAfter)} and try again.`
                : apiErr.message,
            );
            return;
          }
          setValidationError(apiErr.message);
        },
      },
    );
  };

  return {
    phone,
    isLoading: sendOtp.isPending,
    validationError: validationError ?? formatError,
    isPhoneValid,
    termsAgreed,
    toggleTermsAgreed: () => setTermsAgreed(!termsAgreed),
    handlePhoneChange,
    handleContinue,
  };
}

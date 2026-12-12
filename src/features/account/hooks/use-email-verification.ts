import { useState } from 'react';

import {
  formatRetryWait,
  getRetryAfterSeconds,
  useIdentity,
  useRequestEmailCode,
  useVerifyEmail,
} from '@/features/auth';
import { getSelectedLanguage, translate, type TranslationKey } from '@/lib/i18n';
import { ApiError, getErrorMessage, toApiError } from '@/utils/error';

const CODE_ERROR_KEYS: Record<string, TranslationKey> = {
  OTP_INVALID: 'profile.otpInvalid',
  OTP_EXPIRED: 'profile.otpExpired',
  OTP_ATTEMPTS_EXCEEDED: 'profile.otpExceeded',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function useEmailVerification() {
  const { data: identity } = useIdentity();
  const requestCode = useRequestEmailCode();
  const verify = useVerifyEmail();
  const [email, setEmail] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string>();

  const value = email ?? identity?.email ?? '';
  const trimmed = value.trim().toLowerCase();
  const isSavedAndVerified =
    !!identity?.emailVerified && trimmed === (identity.email ?? '').toLowerCase();
  const isSavedUnverified =
    !!identity?.email && trimmed === identity.email.toLowerCase() && !isSavedAndVerified;

  const handleEmailChange = (next: string) => {
    setEmail(next);
    setSentTo(null);
    setError(undefined);
  };

  const handleCodeChange = (next: string) => {
    setCode(next.replace(/\D/g, ''));
    setError(undefined);
  };

  const sendCode = () => {
    const lang = getSelectedLanguage();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError(translate(lang, 'profile.validEmailError'));
      return;
    }
    setError(undefined);
    requestCode.mutate(trimmed, {
      onSuccess: () => {
        setSentTo(trimmed);
        setCode('');
      },
      onError: (e) => {
        const apiErr = toApiError(e);
        const retryAfter = getRetryAfterSeconds(apiErr);
        if (apiErr.status === 429 || retryAfter !== null) {
          setError(
            retryAfter !== null
              ? translate(lang, 'profile.rateLimited', { wait: formatRetryWait(retryAfter) })
              : apiErr.message,
          );
          return;
        }
        setError(apiErr.message);
      },
    });
  };

  const confirm = () => {
    if (!sentTo) return;
    setError(undefined);
    verify.mutate(
      { email: sentTo, code },
      {
        onSuccess: () => {
          setSentTo(null);
          setEmail(null);
          setCode('');
        },
        onError: (e) => {
          const codeKey = e instanceof ApiError && e.code ? CODE_ERROR_KEYS[e.code] : undefined;
          setError(codeKey ? translate(getSelectedLanguage(), codeKey) : getErrorMessage(e));
        },
      },
    );
  };

  return {
    value,
    trimmed,
    code,
    sentTo,
    error,
    isSavedAndVerified,
    isSavedUnverified,
    isSending: requestCode.isPending,
    isVerifying: verify.isPending,
    handleEmailChange,
    handleCodeChange,
    sendCode,
    confirm,
  };
}

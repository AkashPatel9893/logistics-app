import { useEffect, useState } from 'react';

import { useSendOtp, useVerifyOtp } from '@/features/auth/api/use-auth-queries';
import { useAppRules } from '@/features/trip';
import { haptics } from '@/services/native/haptics';
import { goBack, useLocalSearchParams, useRouter } from '@/services/navigation';
import { useAuthStore } from '@/store';
import { toApiError } from '@/utils/error';

import {
  formatRetryWait,
  getRetryAfterSeconds,
  OTP_RESET_COOLDOWN_CODES,
  resolveOtpLength,
} from '../otp-helpers';

const DEFAULT_RESEND_SECONDS = 30;

export function useOtpVerification() {
  const router = useRouter();
  const params = useLocalSearchParams<{ phone?: string; otpLength?: string; resendIn?: string }>();
  const appRules = useAppRules();
  const phone = params.phone ?? '';
  const paramOtpLength = resolveOtpLength(params.otpLength);
  const otpLength = resolveOtpLength(appRules.otpLength, paramOtpLength);

  const [code, setCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(
    () => Number(params.resendIn) || DEFAULT_RESEND_SECONDS,
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const showError = (message: string) => {
    setValidationError(message);
    setShakeKey((key) => key + 1);
  };

  const isCountingDown = secondsLeft > 0;
  useEffect(() => {
    if (!isCountingDown) return;
    const timer = setInterval(() => setSecondsLeft((prev) => Math.max(prev - 1, 0)), 1000);
    return () => clearInterval(timer);
  }, [isCountingDown]);

  const verify = useVerifyOtp();
  const resend = useSendOtp();

  const handleCodeChange = (value: string) => {
    setValidationError(null);
    setCode(value.slice(0, otpLength));
  };

  const handleVerify = (value: string = code) => {
    if (verify.isPending) return;
    if (value.length !== otpLength) {
      showError(`Enter all ${otpLength} digits of the code`);
      return;
    }
    verify.mutate(
      { phone, otp: value },
      {
        onSuccess: (session) => {
          haptics.success();
          useAuthStore.getState().signIn(session);
          router.replace(session.user.isOnboarded ? '/home' : '/onboarding');
        },
        onError: (error) => {
          const apiErr = toApiError(error);
          const retryAfter = getRetryAfterSeconds(apiErr);
          if (apiErr.status === 429 || retryAfter !== null) {
            if (retryAfter !== null) setSecondsLeft(retryAfter);
            showError(
              retryAfter !== null
                ? `Too many attempts. Please wait ${formatRetryWait(retryAfter)} and try again.`
                : apiErr.message,
            );
            setCode('');
            return;
          }
          if (apiErr.code !== null && OTP_RESET_COOLDOWN_CODES.has(apiErr.code)) {
            setSecondsLeft(0);
          }
          showError(apiErr.message);
          setCode('');
        },
      },
    );
  };

  const handleResend = () => {
    if (secondsLeft > 0 || resend.isPending) return;
    setValidationError(null);
    resend.mutate(
      { phone, otpLength },
      {
        onSuccess: (challenge) => {
          setSecondsLeft(challenge.resendInSeconds);
          setCode('');
        },
        onError: (error) => {
          const apiErr = toApiError(error);
          const retryAfter = getRetryAfterSeconds(apiErr);
          if (apiErr.status === 429 || retryAfter !== null) {
            if (retryAfter !== null) setSecondsLeft(retryAfter);
            showError(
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
    otpLength,
    code,
    handleCodeChange,
    secondsLeft,
    isVerifying: verify.isPending,
    isResending: resend.isPending,
    validationError,
    shakeKey,
    handleVerify,
    handleResend,
    navigateBack: () => goBack(router),
  };
}

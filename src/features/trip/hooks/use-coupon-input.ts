import { useState } from 'react';

import { getSelectedLanguage, translate, type TranslationKey } from '@/lib/i18n';
import { ApiError, getErrorMessage } from '@/utils/error';
import { goBack, useRouter } from '@/services/navigation';
import { useValidateCoupon } from '@/features/trip/api/use-catalog-queries';
import { useTripStore } from '@/store';

const REASON_CODE_KEY: Record<string, TranslationKey> = {
  COUPON_NOT_FOUND: 'offers.errNotFound',
  COUPON_NOT_STARTED: 'offers.errNotStarted',
  COUPON_EXPIRED: 'offers.errExpired',
  COUPON_NOT_APPLICABLE: 'offers.errNotApplicable',
  COUPON_MIN_ORDER_NOT_MET: 'offers.errMinOrderNotMet',
  COUPON_USAGE_LIMIT_REACHED: 'offers.errUsageLimitReached',
};

export function useCouponInput(priceQuoteId?: string | null) {
  const router = useRouter();
  const validate = useValidateCoupon();
  const appliedCode = useTripStore((state) => state.draft.couponCode);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onChangeCode = (text: string) => {
    setCode(text.replace(/\s/g, '').toUpperCase());
    setError(null);
  };

  const applyCode = (value: string) => {
    useTripStore.getState().setCouponCode(value);
    goBack(router);
  };

  const removeCode = () => {
    useTripStore.getState().setCouponCode(null);
  };

  const handleTypedApply = async () => {
    const lang = getSelectedLanguage();
    const trimmed = code.trim();
    if (!trimmed || validate.isPending) return;
    if (trimmed.length < 3) {
      setError(translate(lang, 'offers.errMinLength'));
      return;
    }
    if (trimmed.length > 32) {
      setError(translate(lang, 'offers.errMaxLength'));
      return;
    }
    try {
      const result = await validate.mutateAsync({
        code: trimmed,
        priceQuoteId: priceQuoteId ?? null,
      });
      if (!result.valid) {
        const key =
          (result.reasonCode && REASON_CODE_KEY[result.reasonCode]) || 'offers.errInvalid';
        setError(translate(lang, key));
        return;
      }
      applyCode(result.coupon?.code ?? trimmed);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 429 || err.code === 'COUPON_RATE_LIMITED')) {
        setError(translate(lang, 'offers.errRateLimited'));
        return;
      }
      setError(getErrorMessage(err));
    }
  };

  return {
    appliedCode,
    code,
    error,
    isValidating: validate.isPending,
    onChangeCode,
    applyCode,
    removeCode,
    handleTypedApply,
  };
}

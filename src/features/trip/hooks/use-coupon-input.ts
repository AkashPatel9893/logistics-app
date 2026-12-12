import { useState } from 'react';

import { getErrorMessage } from '@/utils/error';
import { goBack, useRouter } from '@/services/navigation';
import { useValidateCoupon } from '@/features/trip/api/use-catalog-queries';
import { useTripStore } from '@/store';

export function useCouponInput() {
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
    const trimmed = code.trim();
    if (!trimmed || validate.isPending) return;
    if (trimmed.length < 3) {
      setError('Coupon code must be at least 3 characters.');
      return;
    }
    if (trimmed.length > 32) {
      setError('Coupon code must be at most 32 characters.');
      return;
    }
    try {
      const coupon = await validate.mutateAsync(trimmed);
      applyCode(coupon.code);
    } catch (err) {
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

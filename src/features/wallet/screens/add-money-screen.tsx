import { useState } from 'react';

import {
  AppKeyboardAvoidingView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
  LargeTitleScrollView,
  useAppSafeAreaInsets,
  useLargeTitle,
} from '@/components/layout';
import { AppText, AppView, Button, ChoiceChip, CloseButton, TextField } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { formatFare } from '@/utils/format';
import { goBack, useLocalSearchParams, useRouter } from '@/services/navigation';
import { TOPUP_MAX, TOPUP_MIN, TOPUP_PRESETS } from '@/features/payments';

/** Add money to Ryno credits: pick or type an amount, then pay it on Checkout (Easebuzz). */
export function AddMoneyScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const insets = useAppSafeAreaInsets();
  const [text, setText] = useState('');
  const { scrollY, scrollRef, onScroll } = useLargeTitle();
  const amount = Number(text);
  const valid = Number.isInteger(amount) && amount >= TOPUP_MIN && amount <= TOPUP_MAX;
  const error =
    text.length > 0 && !valid
      ? t('wallet.amountRangeError', { min: formatFare(TOPUP_MIN), max: formatFare(TOPUP_MAX) })
      : undefined;

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar
        title={t('wallet.addMoney')}
        scrollY={scrollY}
        leading={<CloseButton onPress={() => goBack(router)} />}
      />
      <AppKeyboardAvoidingView className="flex-1" keyboardVerticalOffset={-insets.bottom}>
        <LargeTitleScrollView
          scrollRef={scrollRef}
          onScroll={onScroll}
          contentContainerClassName="px-5 pb-8"
        >
          <LargeTitle title={t('wallet.addMoney')} />
          <AppText className="mt-1 text-label-md text-muted">
            {t('wallet.addMoneySubtitle')}
          </AppText>

          <TextField
            variant="outlined"
            value={text}
            onChangeText={(value) => setText(value.replace(/[^0-9]/g, '').slice(0, 5))}
            placeholder={t('wallet.amountPlaceholder')}
            accessibilityLabel={t('wallet.amountAccessibility')}
            keyboardType="number-pad"
            autoFocus
            inputClassName="text-heading-md font-bold tabular-nums"
            leading={<AppText className="text-heading-md font-bold text-foreground">₹</AppText>}
            error={error}
            className="mt-5"
          />

          <AppView row className="mt-4 items-stretch gap-2">
            {TOPUP_PRESETS.map((preset) => (
              <ChoiceChip
                key={preset}
                label={formatFare(preset)}
                selected={amount === preset}
                accessibilityRole="radio"
                onPress={() => setText(String(preset))}
                className="flex-1 px-2"
                textClassName="tabular-nums"
              />
            ))}
          </AppView>
        </LargeTitleScrollView>

        <AppView className="border-t border-divider px-5 pb-safe-offset-3 pt-3">
          <Button
            label={
              valid
                ? t('wallet.continueWithAmount', { amount: formatFare(amount) })
                : t('common.continue')
            }
            variant="primary"
            size="lg"
            disabled={!valid}
            onPress={() =>
              router.push({
                pathname: '/checkout',
                params: {
                  for: 'topup',
                  amount: String(amount),
                  ...(returnTo ? { returnTo } : {}),
                },
              })
            }
          />
        </AppView>
      </AppKeyboardAvoidingView>
    </AppView>
  );
}

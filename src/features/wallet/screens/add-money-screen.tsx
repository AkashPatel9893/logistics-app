import { useState } from 'react';

import { AppKeyboardAvoidingView, AppScrollView, FocusAwareStatusBar } from '@/components/layout';
import { AppPressable, AppText, AppView, Button, CloseButton, TextField } from '@/components/ui';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';
import { goBack, useRouter } from '@/services/navigation';
import { TOPUP_MAX, TOPUP_MIN, TOPUP_PRESETS } from '@/features/payments';

/** Add money to Ryno credits: pick or type an amount, then pay it on Checkout (Easebuzz). */
export function AddMoneyScreen() {
  const router = useRouter();
  const [text, setText] = useState('');
  const amount = Number(text);
  const valid = Number.isInteger(amount) && amount >= TOPUP_MIN && amount <= TOPUP_MAX;
  const error =
    text.length > 0 && !valid
      ? `Enter a whole amount from ${formatFare(TOPUP_MIN)} to ${formatFare(TOPUP_MAX)}`
      : undefined;

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <AppView className="h-14 justify-center px-2">
        <CloseButton onPress={() => goBack(router)} />
      </AppView>
      <AppKeyboardAvoidingView className="flex-1">
        <AppScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="px-5 pb-8">
          <AppText
            accessibilityRole="header"
            className="mt-2 text-[36px] font-bold tracking-tight text-foreground"
          >
            Add money
          </AppText>
          <AppText className="mt-1 text-[16px] text-muted">
            To your Ryno credits, for trips and tips
          </AppText>

          <TextField
            variant="outlined"
            value={text}
            onChangeText={(value) => setText(value.replace(/[^0-9]/g, '').slice(0, 5))}
            placeholder="Amount"
            accessibilityLabel="Amount in rupees"
            keyboardType="number-pad"
            leading={
              <AppText className="mr-2 text-[18px] font-semibold text-foreground">₹</AppText>
            }
            error={error}
            className="mt-8"
          />

          <AppView row className="mt-4 flex-wrap gap-2">
            {TOPUP_PRESETS.map((preset) => {
              const selected = amount === preset;
              return (
                <AppPressable
                  key={preset}
                  onPress={() => setText(String(preset))}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  className={cn(
                    'rounded-full border px-4 py-2.5',
                    selected ? 'border-foreground bg-foreground' : 'border-border bg-surface',
                  )}
                >
                  <AppText
                    className={cn(
                      'text-[15px] font-semibold',
                      selected ? 'text-background' : 'text-foreground',
                    )}
                  >
                    {formatFare(preset)}
                  </AppText>
                </AppPressable>
              );
            })}
          </AppView>
        </AppScrollView>

        <AppView className="border-t border-divider px-5 pb-safe-offset-3 pt-3">
          <Button
            label={valid ? `Continue with ${formatFare(amount)}` : 'Continue'}
            variant="brand"
            size="lg"
            disabled={!valid}
            onPress={() =>
              router.push({
                pathname: '/checkout',
                params: { for: 'topup', amount: String(amount) },
              })
            }
          />
        </AppView>
      </AppKeyboardAvoidingView>
    </AppView>
  );
}

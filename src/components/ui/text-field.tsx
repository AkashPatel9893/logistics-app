import type { ReactNode } from 'react';

import { cn } from '@/utils/cn';

import { AppText } from './app-text';
import { AppTextInput, type AppTextInputProps } from './app-text-input';
import { AppView } from './app-view';

export type TextFieldVariant = 'outlined' | 'filled';

export interface TextFieldProps extends Omit<AppTextInputProps, 'className'> {
  variant?: TextFieldVariant;
  label?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  highlighted?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  className?: string;
  inputClassName?: string;
}

const VARIANTS = {
  outlined: {
    label: 'mb-1.5 text-label-sm font-bold text-foreground-emphasis',
    required: 'text-label-sm font-bold text-danger',
    field: 'min-h-14 flex-row gap-2 rounded-2xl border bg-surface px-4',
    idleBorder: 'border-border',
    input: 'flex-1 self-stretch py-2 text-label-md font-semibold text-foreground',
    error: 'mt-1 text-label-xs font-medium text-error',
  },
  filled: {
    label: 'mb-1.5 text-label-xs font-semibold text-muted',
    required: 'text-label-xs font-semibold text-danger',
    field: 'min-h-12 flex-row gap-2 rounded-xl border bg-surface-muted px-4',
    idleBorder: 'border-transparent',
    input: 'flex-1 self-stretch py-2.5 text-label-sm font-medium text-foreground',
    error: 'mt-1 text-label-xs font-medium text-error',
  },
} as const;

export function TextField({
  variant = 'filled',
  label,
  required = false,
  error,
  hint,
  highlighted = false,
  leading,
  trailing,
  className,
  inputClassName,
  accessibilityLabel,
  ...inputProps
}: TextFieldProps) {
  const styles = VARIANTS[variant];
  const isLocked = inputProps.editable === false;

  return (
    <AppView className={className}>
      {label ? (
        <AppText className={styles.label}>
          {label}
          {required ? <AppText className={styles.required}> *</AppText> : null}
        </AppText>
      ) : null}

      <AppView
        className={cn(
          styles.field,
          inputProps.multiline ? 'items-start' : 'items-center',
          error ? 'border-error' : highlighted ? 'border-brand' : styles.idleBorder,
          isLocked && 'bg-surface-muted',
        )}
      >
        {leading}
        <AppTextInput
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityHint={error}
          className={cn(styles.input, inputClassName, isLocked && 'text-muted')}
          {...inputProps}
        />
        {trailing}
      </AppView>

      {error ? (
        <AppText className={styles.error}>{error}</AppText>
      ) : hint ? (
        <AppText className="mt-1 text-label-xs text-subtle">{hint}</AppText>
      ) : null}
    </AppView>
  );
}

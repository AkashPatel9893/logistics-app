import type { ComponentPropsWithRef } from 'react';
import { TextInput, type TextInputInstance } from 'react-native';

import { cn } from '@/utils/cn';

import { resolveSansFontFamily, useFontScaleLimits } from './app-text';

export type AppTextInputInstance = TextInputInstance;

export interface AppTextInputProps extends ComponentPropsWithRef<typeof TextInput> {
  className?: string;
}

export function AppTextInput({
  className,
  style,
  placeholderTextColorClassName = 'accent-icon-subtle',
  cursorColorClassName = 'accent-brand',
  selectionColorClassName = 'accent-brand/30',
  ...props
}: AppTextInputProps) {
  const mergedClasses = cn('text-foreground', className);
  const fontFamily = resolveSansFontFamily(mergedClasses);
  const scale = useFontScaleLimits(mergedClasses);

  return (
    <TextInput
      {...scale.props}
      placeholderTextColorClassName={placeholderTextColorClassName}
      cursorColorClassName={cursorColorClassName}
      selectionColorClassName={selectionColorClassName}
      className={mergedClasses}
      style={[
        fontFamily ? { fontFamily, fontWeight: 'normal' } : null,
        scale.style,
        // A line height on a one-line field pushes the text off centre on iOS: keep it natural.
        props.multiline ? null : { lineHeight: undefined },
        style,
      ]}
      {...props}
    />
  );
}

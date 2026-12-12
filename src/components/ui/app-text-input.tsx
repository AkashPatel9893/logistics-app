import type { ComponentPropsWithRef } from 'react';
import { Platform, TextInput, type TextInputInstance } from 'react-native';

import { cn } from '@/utils/cn';

import { resolveSansFontFamily, stripTypeSizeClasses, useFontScaleLimits } from './app-text';

export type AppTextInputInstance = TextInputInstance;

export interface AppTextInputProps extends ComponentPropsWithRef<typeof TextInput> {
  className?: string;
}

export function AppTextInput({
  className,
  style,
  maxFontSizeMultiplier,
  allowFontScaling,
  textAlignVertical,
  placeholderTextColorClassName = 'accent-icon-subtle',
  cursorColorClassName = 'accent-brand',
  selectionColorClassName = 'accent-brand/30',
  ...props
}: AppTextInputProps) {
  const mergedClasses = cn('text-foreground', className);
  const fontFamily = resolveSansFontFamily(mergedClasses);
  const scale = useFontScaleLimits(mergedClasses, {
    maxScale: maxFontSizeMultiplier,
    allowFontScaling,
  });

  return (
    <TextInput
      {...props}
      {...scale.props}
      textAlignVertical={textAlignVertical ?? (props.multiline ? 'top' : 'center')}
      placeholderTextColorClassName={placeholderTextColorClassName}
      cursorColorClassName={cursorColorClassName}
      selectionColorClassName={selectionColorClassName}
      className={scale.style ? stripTypeSizeClasses(mergedClasses) : mergedClasses}
      style={[
        Platform.OS === 'android' ? { includeFontPadding: false } : null,
        fontFamily ? { fontFamily, fontWeight: 'normal' } : null,
        scale.style,
        // A line height on a one-line field pushes the text off centre on iOS: keep it natural.
        // Never send { lineHeight: undefined } on Android Fabric: AndroidTextInputProps resets
        // explicit undefined lineHeight to 0.0 instead of NaN, collapsing the input height to 0.
        Platform.OS === 'ios' && !props.multiline ? { lineHeight: undefined } : null,
        style,
      ]}
    />
  );
}

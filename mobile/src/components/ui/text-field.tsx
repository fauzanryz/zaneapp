import { useState } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

export function TextField({
  multiline,
  onFocus,
  onBlur,
  placeholderTextColor,
  ...props
}: TextInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      multiline={multiline}
      placeholderTextColor={placeholderTextColor ?? '#94A3B8'}
      {...props}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      className={[
        'w-full rounded-xl border bg-card text-[15px] text-foreground',
        multiline ? 'min-h-24 px-4 py-3' : 'h-12 px-4',
        focused ? 'border-brand' : 'border-input',
      ].join(' ')}
    />
  );
}

import { useState } from 'react';
import { TextInput, type TextInputProps } from 'react-native';

export function TextField({
  multiline,
  onFocus,
  onBlur,
  placeholderTextColor,
  className,
  ...props
}: TextInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      multiline={multiline}
      placeholderTextColor={placeholderTextColor ?? '#9AA4AE'}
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
        'w-full rounded-2xl border px-4 text-[15px] text-foreground',
        multiline ? 'min-h-28 py-3.5' : 'h-[52px]',
        focused ? 'border-primary bg-card' : 'border-border bg-card',
        className ?? '',
      ].join(' ')}
    />
  );
}

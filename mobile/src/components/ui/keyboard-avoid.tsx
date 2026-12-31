import { Fragment, useEffect, useState } from 'react';
import { Keyboard, Platform, View, type ViewProps } from 'react-native';

function useKeyboardHeight() {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, (event) =>
      setHeight(event.endCoordinates?.height ?? 0)
    );
    const hide = Keyboard.addListener(hideEvent, () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return height;
}

export const KeyboardProvider: React.ComponentType<{ children: React.ReactNode }> =
  function KeyboardProviderFallback({ children }: { children: React.ReactNode }) {
    return <Fragment>{children}</Fragment>;
  };

export function KeyboardAvoidingView({
  children,
  behavior: _behavior,
  keyboardVerticalOffset: _offset,
  style,
  ...rest
}: ViewProps & { behavior?: unknown; keyboardVerticalOffset?: number }) {
  const height = useKeyboardHeight();
  return (
    <View {...rest} style={[style, { paddingBottom: height }]}>
      {children}
    </View>
  );
}

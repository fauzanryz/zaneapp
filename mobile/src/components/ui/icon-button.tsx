import { useState } from 'react';
import { Animated, Pressable } from 'react-native';
import { SymbolView } from 'expo-symbols';

type IconButtonProps = {
  name: React.ComponentProps<typeof SymbolView>['name'];
  label: string;
  onPress: () => void;
  variant?: 'solid' | 'outline' | 'ghost';
  tone?: 'default' | 'destructive' | 'muted';
  disabled?: boolean;
  size?: number;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function IconButton({
  name,
  label,
  onPress,
  variant = 'ghost',
  tone = 'default',
  disabled = false,
  size = 18,
}: IconButtonProps) {
  const container =
    variant === 'solid'
      ? 'bg-primary'
      : variant === 'outline'
        ? 'bg-card border border-border'
        : '';
  const tint = tone === 'destructive' ? '#b91c1c' : tone === 'muted' ? '#6b7280' : variant === 'solid' ? '#ffffff' : '#0a0a0a';
  const [scale] = useState(() => new Animated.Value(1));

  function animate(toValue: number, duration: number) {
    Animated.timing(scale, { toValue, duration, useNativeDriver: true }).start();
  }

  return (
    <AnimatedPressable
      accessibilityLabel={label}
      accessibilityRole="button"
      className={`h-10 w-10 items-center justify-center rounded-full active:opacity-70 ${container}`}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      onPressIn={() => {
        if (!disabled) animate(0.92, 90);
      }}
      onPressOut={() => animate(1, 120)}
      style={{ transform: [{ scale }] }}>
      <SymbolView name={name} size={size} tintColor={tint} />
    </AnimatedPressable>
  );
}

import { useState } from 'react';
import { Animated, Pressable } from 'react-native';
import { SymbolView } from '@/components/ui/icon';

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
  const tint = tone === 'destructive' ? '#8E2434' : tone === 'muted' ? '#636E7B' : variant === 'solid' ? '#ffffff' : '#1F2933';
  const [scale] = useState(() => new Animated.Value(1));

  function animate(toValue: number, duration: number) {
    Animated.timing(scale, { toValue, duration, useNativeDriver: true }).start();
  }

  return (
    <AnimatedPressable
      accessibilityLabel={label}
      accessibilityRole="button"
      className={`h-10 w-10 items-center justify-center rounded-full active:scale-[0.97] active:opacity-75 ${container}`}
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

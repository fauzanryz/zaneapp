import { Pressable } from 'react-native';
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
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      className={`h-10 w-10 items-center justify-center rounded-full active:opacity-70 ${container}`}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}>
      <SymbolView name={name} size={size} tintColor={tint} />
    </Pressable>
  );
}

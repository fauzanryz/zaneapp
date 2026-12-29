import { View } from 'react-native';

import { cn } from '@/lib/utils';

import { Text } from '@/components/ui/text';
type BadgeTone = 'solid' | 'outline' | 'subtle' | 'danger' | 'positive' | 'brand';

const toneClasses: Record<BadgeTone, { container: string; text: string }> = {
  solid: { container: 'border-transparent bg-primary', text: 'text-primary-foreground' },
  outline: { container: 'border-border bg-transparent', text: 'text-muted-foreground' },
  subtle: { container: 'border-transparent bg-secondary', text: 'text-secondary-foreground' },
  danger: { container: 'border-transparent bg-destructive/15', text: 'text-destructive' },
  positive: { container: 'border-transparent bg-success/15', text: 'text-success' },
  brand: { container: 'border-transparent bg-brand/10', text: 'text-brand' },
};

type BadgeProps = {
  label: string;
  tone?: BadgeTone;
  className?: string;
};

export function Badge({ label, tone = 'subtle', className }: BadgeProps) {
  const toneClass = toneClasses[tone];
  return (
    <View className={cn('self-start rounded-md border px-2 py-0.5', toneClass.container, className)}>
      <Text className={cn('text-[12px] font-medium leading-4', toneClass.text)}>{label}</Text>
    </View>
  );
}

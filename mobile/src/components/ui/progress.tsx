import { View } from 'react-native';

import { cn } from '@/lib/utils';

import { Text } from '@/components/ui/text';
type ProgressProps = {
  value: number;
  tone?: 'default' | 'danger';
  className?: string;
};

export function Progress({ value, tone = 'default', className }: ProgressProps) {
  const percent = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(percent) }}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-muted', className)}>
      <View
        className={cn('h-full rounded-full', tone === 'danger' ? 'bg-destructive' : 'bg-primary')}
        style={{ width: `${percent}%` }}
      />
    </View>
  );
}

export function ProgressLabel({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Text className="text-sm text-foreground">{label}</Text>
      <Text className="text-xs text-muted-foreground">{value}</Text>
    </View>
  );
}

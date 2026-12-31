import { View } from 'react-native';

import { cn } from '@/lib/utils';

import { Text } from '@/components/ui/text';
type SectionHeaderProps = {
  title: string;
  description?: string;
  eyebrow?: string;
  right?: React.ReactNode;
  className?: string;
};

export function SectionHeader({ title, description, eyebrow, right, className }: SectionHeaderProps) {
  return (
    <View className={cn('flex-row items-end justify-between gap-3', className)}>
      <View className="flex-1 gap-1">
        {eyebrow ? (
          <Text className="text-[12px] font-semibold uppercase tracking-[0.08em] text-highlight">{eyebrow}</Text>
        ) : null}
        <Text accessibilityRole="header" className="text-[17px] font-semibold tracking-[-0.01em] text-foreground">
          {title}
        </Text>
        {description ? (
          <Text className="text-[13px] leading-5 text-muted-foreground">{description}</Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

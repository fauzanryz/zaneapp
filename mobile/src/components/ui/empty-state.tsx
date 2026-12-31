import { View } from 'react-native';

import { SymbolView } from '@/components/ui/icon';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';

type EmptyStateProps = {
  title: string;
  description?: string;
  icon?: React.ComponentProps<typeof SymbolView>['name'];
  align?: 'row' | 'center';
};

export function EmptyState({ title, description, icon, align = 'row' }: EmptyStateProps) {
  if (align === 'center') {
    return (
      <Card variant="subtle" className="items-center gap-2 px-5 py-8">
        {icon ? (
          <View className="h-12 w-12 items-center justify-center rounded-full bg-accent">
            <SymbolView name={icon} size={22} tintColor="#0F2F52" />
          </View>
        ) : null}
        <Text className="text-[15px] font-semibold text-foreground">{title}</Text>
        {description ? (
          <Text className="text-center text-[13px] leading-5 text-muted-foreground">{description}</Text>
        ) : null}
      </Card>
    );
  }

  return (
    <Card variant="subtle" className="flex-row items-center gap-3 px-4 py-4">
      {icon ? (
        <View className="h-10 w-10 items-center justify-center rounded-full bg-accent">
          <SymbolView name={icon} size={18} tintColor="#0F2F52" />
        </View>
      ) : null}
      <View className="flex-1 gap-0.5">
        <Text className="text-sm font-semibold text-foreground">{title}</Text>
        {description ? (
          <Text className="text-[13px] leading-5 text-muted-foreground">{description}</Text>
        ) : null}
      </View>
    </Card>
  );
}

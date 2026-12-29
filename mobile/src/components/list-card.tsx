import { Pressable, View } from 'react-native';
import { SymbolView } from '@/components/ui/icon';

import { Card } from '@/components/ui/card';

import { Text } from '@/components/ui/text';
type ListCardProps = {
  children: React.ReactNode;
};

export function ListCard({ children }: ListCardProps) {
  return (
    <Card variant="subtle" className="gap-0 overflow-hidden px-0 py-0">
      {children}
    </Card>
  );
}

type ListRowProps = {
  title: string;
  subtitle?: React.ReactNode;
  right?: React.ReactNode;
  leading?: React.ReactNode;
  onPress?: () => void;
  divider?: boolean;
  accessibilityLabel?: string;
};

export function ListRow({
  title,
  subtitle,
  right,
  leading,
  onPress,
  divider = true,
  accessibilityLabel,
}: ListRowProps) {
  const content = (
    <>
      {leading ? (
        <View className="h-9 w-9 items-center justify-center rounded-full bg-secondary">
          {leading}
        </View>
      ) : null}
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="text-[15px] font-medium text-foreground" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-xs text-muted-foreground" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {onPress ? (
        <SymbolView
          name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
          size={16}
          tintColor="#64748B"
        />
      ) : null}
    </>
  );

  const className = 'min-h-14 flex-row items-center gap-3 px-4 py-2 ' + (divider ? 'border-t border-border' : '');

  if (!onPress) {
    return (
      <View accessibilityLabel={accessibilityLabel} className={className}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      className={className + ' active:scale-[0.97] active:opacity-75'}
      onPress={onPress}>
      {content}
    </Pressable>
  );
}

import { isValidElement } from 'react';
import { Pressable, useColorScheme, View } from 'react-native';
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
  // ponytail: warna ikon menentukan warna lingkaran; ganti ke prop eksplisit kalau perlu nuansa lain.
  const leadingTint =
    isValidElement(leading) && typeof leading.props === 'object' && leading.props !== null
      ? (leading.props as { tintColor?: string }).tintColor
      : undefined;
  const isDark = useColorScheme() === 'dark';
  const leadingSurface = isDark
    ? leadingTint === '#8E2434'
      ? 'rgba(227,143,155,0.16)'
      : 'rgba(158,195,224,0.14)'
    : leadingTint === '#8E2434'
      ? '#F7ECEE'
      : leadingTint === '#1E5678' || leadingTint === '#2C5478'
        ? '#EAF0F6'
        : '#EEF1F4';

  const content = (
    <>
      {leading ? (
        <View
          className="h-10 w-10 items-center justify-center rounded-full"
          style={{ backgroundColor: leadingSurface }}>
          {leading}
        </View>
      ) : null}
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="text-[15px] font-medium text-foreground" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
      {onPress ? (
        <SymbolView
          name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
          size={16}
          tintColor="#636E7B"
        />
      ) : null}
    </>
  );

  const className = 'min-h-[58px] flex-row items-center gap-3 px-4 py-2.5 ' + (divider ? 'border-t border-border' : '');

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

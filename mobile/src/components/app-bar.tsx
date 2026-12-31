import { Pressable, View } from 'react-native';
import { SymbolView } from '@/components/ui/icon';


import { Text } from '@/components/ui/text';
type AppBarProps = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
};

export function AppBar({ title, subtitle, onBack, right }: AppBarProps) {
  return (
    <View className="flex-row items-center gap-3">
      {onBack ? (
        <Pressable
          accessibilityLabel="Kembali"
          accessibilityRole="button"
          className="h-10 w-10 items-center justify-center rounded-full bg-secondary active:scale-[0.97] active:opacity-75"
          hitSlop={8}
          onPress={onBack}>
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={20}
            tintColor="#1F2933"
          />
        </Pressable>
      ) : null}
      <View className="min-w-0 flex-1 gap-0.5">
        <Text
          accessibilityRole="header"
          className="text-[26px] font-semibold leading-8 tracking-[-0.03em] text-foreground"
          numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-[13px] leading-5 text-muted-foreground" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View className="flex-row items-center gap-2">{right}</View> : null}
    </View>
  );
}

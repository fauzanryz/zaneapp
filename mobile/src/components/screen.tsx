import type { PropsWithChildren } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type ScreenProps = PropsWithChildren<{
  title: string;
  description?: string;
  className?: string;
  contentClassName?: string;
  onBack?: () => void;
}>;

export function Screen({
  title,
  description,
  className,
  contentClassName,
  onBack,
  children,
}: ScreenProps) {
  return (
    <SafeAreaView className={`flex-1 bg-background ${className ?? ''}`} edges={['top']}>
      <ScrollView
        className="flex-1"
        contentContainerClassName={`mx-auto w-full max-w-[720px] gap-6 px-5 pb-24 pt-6 ${contentClassName ?? ''}`}
        showsVerticalScrollIndicator={false}>
        {onBack ? (
          <Pressable
            accessibilityLabel="Kembali"
            accessibilityRole="button"
            className="-mb-3 self-start py-1 pr-4 active:opacity-70"
            onPress={onBack}>
            <Text className="text-sm font-medium text-muted-foreground">← Kembali</Text>
          </Pressable>
        ) : null}
        <View className="gap-3">
          <View className="gap-1">
            <Text
              accessibilityRole="header"
              className="text-[26px] font-semibold leading-8 tracking-[-0.02em] text-foreground">
              {title}
            </Text>
            {description ? (
              <Text className="text-sm leading-5 text-muted-foreground">{description}</Text>
            ) : null}
          </View>
          <View className="h-px bg-border" />
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

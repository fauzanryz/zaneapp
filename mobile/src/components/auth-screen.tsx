import { ActivityIndicator, Image, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { HeroCard } from '@/components/ui/hero-card';
import { useAuth } from '@/contexts/use-auth';

import { Text } from '@/components/ui/text';
const highlights = ['Keuangan', 'Planner', 'Ibadah', 'Asisten AI'];

export function AuthScreen() {
  const { error, isBusy, signIn } = useAuth();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="mx-auto w-full max-w-[460px] flex-1 justify-center gap-5 px-5">
        <HeroCard>
          <View className="gap-5 px-5 pb-6 pt-6">
            <Image
              accessibilityLabel="ZaneApp"
              className="h-12 w-12 rounded-2xl"
              source={require('../../assets/images/icon.png')}
            />
            <View className="gap-2">
              <Text className="text-[28px] font-semibold leading-[1.2] tracking-tight text-white">
                One place, sorted.
              </Text>
              <Text className="text-[15px] leading-6 text-[#B8C7D9]">
                Keuangan, tugas, dan ibadah dalam satu tempat. Ditemani asisten AI yang siap
                bantu mencatat dan mengingatkan.
              </Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              {highlights.map((item) => (
                <View
                  key={item}
                  className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1">
                  <Text className="text-[11px] font-medium text-[#DCE7F2]" numberOfLines={1}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        </HeroCard>

        <View className="gap-4 rounded-2xl border border-border bg-card p-5">
          <Button
            accessibilityLabel="Masuk dengan Google"
            className="h-14 rounded-2xl"
            disabled={isBusy}
            onPress={() => void signIn()}
            size="lg">
            {isBusy ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <View className="flex-row items-center gap-3">
                <View className="h-6 w-6 items-center justify-center rounded-full bg-background">
                  <Text className="text-xs font-bold text-foreground">G</Text>
                </View>
                <Text className="text-base font-semibold text-primary-foreground">
                  Masuk dengan Google
                </Text>
              </View>
            )}
          </Button>

          {error ? (
            <Text accessibilityRole="alert" className="text-sm leading-5 text-destructive">
              {error}
            </Text>
          ) : null}

        </View>
      </View>
    </SafeAreaView>
  );
}

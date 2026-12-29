import { ActivityIndicator, Image, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/use-auth';

import { Text } from '@/components/ui/text';
const highlights = ['Keuangan', 'Planner', 'Ibadah'];

export function AuthScreen() {
  const { error, isBusy, signIn } = useAuth();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="mx-auto w-full max-w-[460px] flex-1 justify-center gap-8 px-6">
        <View className="gap-5">
          <Image
            accessibilityLabel="ZaneApp"
            className="h-12 w-12 rounded-2xl"
            source={require('../../assets/images/icon.png')}
          />
          <View className="gap-2">
            <Text className="text-[13px] font-medium text-muted-foreground">
              ZaneApp
            </Text>
            <Text className="text-4xl font-semibold leading-[1.15] tracking-tight text-foreground">
              Atur uang, tugas, dan ibadah dalam satu tempat.
            </Text>
            <Text className="text-base leading-6 text-muted-foreground">
              Masuk dengan Google untuk menyimpan data pribadimu. Setiap akun terpisah dan hanya
              bisa diakses olehmu.
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-2">
            {highlights.map((item) => (
              <View key={item} className="rounded-full border border-border bg-card px-3 py-1.5">
                <Text className="text-xs font-medium text-muted-foreground">{item}</Text>
              </View>
            ))}
          </View>
        </View>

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

          <Text className="text-xs leading-5 text-muted-foreground">
            Dengan masuk, kamu menyetujui data akun dipakai hanya untuk menjalankan fitur aplikasi.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

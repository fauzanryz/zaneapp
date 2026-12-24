import {
  Pressable,
  Text,
  View,
} from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import { Screen } from '@/components/screen';
import { useAppTheme } from '@/contexts/theme-context';
import { useAuth } from '@/contexts/use-auth';

export default function ProfileScreen() {
  const { error, isBusy, session, signOut } = useAuth();
  const { mode, setMode } = useAppTheme();
  const metadataName = session?.user.user_metadata.full_name;
  const email = session?.user.email ?? 'Akun Google';
  const displayName = typeof metadataName === 'string' && metadataName ? metadataName : email;
  const initial = displayName.trim().charAt(0).toUpperCase() || '?';

  return (
    <Screen title="Profil" contentClassName="gap-8">
      <Card variant="default" className="gap-4 px-5 py-6">
        <View className="flex-row items-center gap-4">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-secondary">
            <Text className="text-xl font-semibold text-foreground">{initial}</Text>
          </View>
          <View className="flex-1 gap-1">
            <Text className="text-lg font-semibold text-foreground" numberOfLines={1}>
              {displayName}
            </Text>
            <Text className="text-sm text-muted-foreground" numberOfLines={1}>
              {email}
            </Text>
          </View>
        </View>
        <View className="flex-row items-center gap-2">
          <Badge label="Akun Google" tone="outline" />
          <Badge label="Data pribadi" tone="subtle" />
        </View>
      </Card>

      <View className="gap-6">
        <Card variant="subtle" className="gap-0 overflow-hidden p-0">
          <SectionHeader title="Akun" className="px-4 py-4" />
          <View className="flex-row items-center justify-between gap-3 px-5 py-4">
            <Text className="text-sm text-muted-foreground">Email</Text>
            <Text className="flex-1 text-right text-sm font-medium text-foreground" numberOfLines={1}>
              {email}
            </Text>
          </View>
          <View className="flex-row items-center justify-between gap-3 border-t border-border px-5 py-4">
            <Text className="text-sm text-muted-foreground">Metode masuk</Text>
            <Text className="text-sm font-medium text-foreground">Google</Text>
          </View>
          <View className="gap-3 border-t border-border px-5 py-4">
            {error ? <Notice message={error} tone="error" /> : null}
            <Button disabled={isBusy} onPress={() => void signOut()} variant="destructive">
              <Text className="text-destructive-foreground">
                {isBusy ? 'Keluar...' : 'Keluar dari akun'}
              </Text>
            </Button>
          </View>
        </Card>

        <Card variant="subtle" className="gap-0 overflow-hidden p-0">
          <SectionHeader title="Tampilan" className="px-4 py-4" />
          <View className="gap-4 px-5 py-4">
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1 gap-1">
                <Text className="text-base font-semibold text-foreground">Tema aplikasi</Text>
                <Text className="text-sm leading-5 text-muted-foreground">
                  Pilih tampilan gelap atau terang.
                </Text>
              </View>
              <Button
                accessibilityLabel={`Ganti ke tema ${mode === 'dark' ? 'terang' : 'gelap'}`}
                onPress={() => setMode(mode === 'dark' ? 'light' : 'dark')}
                variant="outline">
                <Text className="text-foreground">
                  {mode === 'dark' ? 'Tema terang' : 'Tema gelap'}
                </Text>
              </Button>
            </View>
            <View className="flex-row gap-2">
              {[
                { label: 'Gelap', value: 'dark' as const },
                { label: 'Terang', value: 'light' as const },
              ].map((item) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: mode === item.value }}
                  className={`h-10 flex-1 rounded-lg border px-3 py-3 justify-center items-center active:opacity-80 ${
                    mode === item.value
                      ? `border-primary bg-secondary`
                      : 'border-border'
                  }`}
                  key={item.value}
                  onPress={() => setMode(item.value)}>
                  <Text
                    className={`text-sm font-medium ${
                      mode === item.value ? 'text-primary' : 'text-muted-foreground'
                    }`}>
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </Card>
      </View>
    </Screen>
  );
}
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { StatusBar } from 'expo-status-bar';
import { Stack, ThemeProvider, type ErrorBoundaryProps } from 'expo-router';
import '@/global.css';
import { ActivityIndicator, View } from 'react-native';
import { PortalHost } from '@rn-primitives/portal';
import { KeyboardProvider } from '@/components/ui/keyboard-avoid';

import { AuthProvider } from '@/contexts/auth-context';
import { useAuth } from '@/contexts/use-auth';
import { AppThemeProvider, useAppTheme } from '@/contexts/theme-context';
import { configureTaskReminderNotifications } from '@/features/planner/reminder-device';
import { NAV_THEME } from '@/lib/theme';

import { Text } from '@/components/ui/text';
configureTaskReminderNotifications();

function RootNavigator() {
  const { isLoading, session } = useAuth();
  const { mode } = useAppTheme();

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-background">
        <ActivityIndicator color="#0F2F52" />
        <Text className="text-sm text-muted-foreground">Memulihkan sesi...</Text>
      </View>
    );
  }

  return (
    <ThemeProvider value={NAV_THEME[mode]}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
        <Stack.Screen name="auth-callback" />
      </Stack>
      <PortalHost />
    </ThemeProvider>
  );
}

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View className="flex-1 items-center justify-center gap-3 bg-background px-6">
      <Text className="text-base font-semibold text-foreground">Terjadi kesalahan</Text>
      <Text className="text-center text-sm text-muted-foreground">{error.message}</Text>
      <Text
        accessibilityRole="button"
        className="mt-2 text-sm font-semibold text-brand"
        onPress={() => void retry()}>
        Coba lagi
      </Text>
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color="#0F2F52" />
      </View>
    );
  }

  return (
    <KeyboardProvider>
      <AppThemeProvider>
        <StatusBar style="auto" />
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </AppThemeProvider>
    </KeyboardProvider>
  );
}

import { Stack, ThemeProvider } from 'expo-router';
import '@/global.css';
import { ActivityIndicator, Text, View } from 'react-native';
import { PortalHost } from '@rn-primitives/portal';

import { AuthProvider } from '@/contexts/auth-context';
import { useAuth } from '@/contexts/use-auth';
import { AppThemeProvider, useAppTheme } from '@/contexts/theme-context';
import { configureTaskReminderNotifications } from '@/features/planner/reminder-device';
import { NAV_THEME } from '@/lib/theme';

configureTaskReminderNotifications();

function RootNavigator() {
  const { isLoading, session } = useAuth();
  const { mode } = useAppTheme();

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-background">
        <ActivityIndicator />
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

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </AppThemeProvider>
  );
}

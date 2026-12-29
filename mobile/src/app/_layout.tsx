import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack, ThemeProvider } from 'expo-router';
import '@/global.css';
import { ActivityIndicator, View } from 'react-native';
import { PortalHost } from '@rn-primitives/portal';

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
        <ActivityIndicator color="#1a56db" />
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
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  if (!fontsLoaded) {
    return <View className="flex-1 bg-background" />;
  }

  return (
    <AppThemeProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </AppThemeProvider>
  );
}

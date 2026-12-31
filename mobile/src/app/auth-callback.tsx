import { ActivityIndicator, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { useAuth } from '@/contexts/use-auth';

// OAuth redirects land on zaneapp://auth-callback; the session is exchanged in
// lib/auth.ts. Wait until the session is restored, then land on the tabs (or
// the sign-in screen) instead of leaving an empty route visible.
export default function AuthCallback() {
  const router = useRouter();
  const { isLoading, session } = useAuth();

  useEffect(() => {
    if (isLoading) {
      return;
    }
    router.replace(session ? '/(tabs)' : '/sign-in');
  }, [isLoading, router, session]);

  return (
    <View className="flex-1 items-center justify-center bg-background">
      <ActivityIndicator color="#0F2F52" />
    </View>
  );
}

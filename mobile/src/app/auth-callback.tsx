import { useEffect } from 'react';
import { useRouter } from 'expo-router';

// OAuth redirects land on zaneapp://auth-callback; the session is exchanged in
// lib/auth.ts, so this route only needs to send the user back to the app.
export default function AuthCallback() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/(tabs)');
  }, [router]);
  return null;
}

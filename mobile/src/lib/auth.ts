import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { getSupabaseClient } from '@/lib/supabase';

// In a dev client expoConfig.hostUri makes Linking.createURL('') return
// `zaneapp://<lan-ip>:8081`, which changes with every network and cannot be
// allowlisted in Supabase. Use a fixed custom-scheme callback instead.
function getAuthRedirectUrl() {
  const configuredScheme = Constants.expoConfig?.scheme;
  const scheme = Array.isArray(configuredScheme) ? configuredScheme[0] : configuredScheme;
  return `${scheme ?? 'zaneapp'}://auth-callback`;
}

WebBrowser.maybeCompleteAuthSession();

function getQueryValue(
  queryParams: Record<string, string | string[] | undefined> | null | undefined,
  key: string
) {
  const value = queryParams?.[key];
  return Array.isArray(value) ? value[0] : value;
}

export async function signInWithGoogle() {
  const supabase = getSupabaseClient();

  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
    });

    if (error) {
      throw error;
    }

    return true;
  }

  const redirectTo = getAuthRedirectUrl();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
    },
  });

  if (error) {
    throw error;
  }

  if (!data.url) {
    throw new Error('Supabase did not return a Google sign-in URL.');
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') {
    return false;
  }

  const { queryParams } = Linking.parse(result.url);
  const providerError =
    getQueryValue(queryParams, 'error_description') ?? getQueryValue(queryParams, 'error');

  if (providerError) {
    throw new Error(providerError);
  }

  const code = getQueryValue(queryParams, 'code');
  if (!code) {
    throw new Error('Google sign-in did not return an authorization code. Please try again.');
  }

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    throw exchangeError;
  }

  return true;
}

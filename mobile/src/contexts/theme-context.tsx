import { colorScheme, vars } from 'nativewind';
import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { themeTokens, type AppThemeMode } from '@/lib/app-theme';

export type ThemePreference = 'light' | 'dark';

const THEME_PREFERENCE_KEY = 'zaneapp.themePreference';

type ThemeContextValue = {
  mode: AppThemeMode;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function AppThemeProvider({ children }: React.PropsWithChildren) {
  const [preference, setPreferenceState] = useState<ThemePreference>('light');

  useEffect(() => {
    let isMounted = true;
    void SecureStore.getItemAsync(THEME_PREFERENCE_KEY)
      .then((stored) => {
        if (isMounted && stored === 'dark') {
          setPreferenceState('dark');
        }
      })
      .catch(() => undefined);
    return () => {
      isMounted = false;
    };
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    void SecureStore.setItemAsync(THEME_PREFERENCE_KEY, next).catch(() => undefined);
  }, []);

  const mode: AppThemeMode = preference;

  useEffect(() => {
    colorScheme.set(mode);
  }, [mode]);

  const value = useMemo<ThemeContextValue>(
    () => ({ mode, preference, setPreference }),
    [mode, preference, setPreference]
  );
  const style = useMemo(() => vars(themeTokens[mode]), [mode]);

  return (
    <ThemeContext.Provider value={value}>
      <View className="flex-1" style={style}>
        {children}
      </View>
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useAppTheme must be used inside AppThemeProvider.');
  }
  return value;
}

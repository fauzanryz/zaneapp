import { colorScheme, vars } from 'nativewind';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import { themeTokens, type AppThemeMode } from '@/lib/app-theme';

const STORAGE_KEY = 'zaneapp.themeMode';

type ThemeContextValue = {
  mode: AppThemeMode;
  setMode: (mode: AppThemeMode) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isThemeMode(value: unknown): value is AppThemeMode {
  return value === 'dark' || value === 'light';
}

export function AppThemeProvider({ children }: React.PropsWithChildren) {
  const [mode, setModeState] = useState<AppThemeMode>('dark');

  useEffect(() => {
    let isMounted = true;
    void SecureStore.getItemAsync(STORAGE_KEY)
      .then((stored) => {
        if (!isMounted) {
          return;
        }
        const nextMode: AppThemeMode = isThemeMode(stored) ? stored : 'dark';
        setModeState(nextMode);
        colorScheme.set(nextMode);
      })
      .catch(() => {
        colorScheme.set('dark');
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const setMode = useCallback((nextMode: AppThemeMode) => {
    setModeState(nextMode);
    colorScheme.set(nextMode);
    void SecureStore.setItemAsync(STORAGE_KEY, nextMode);
  }, []);

  const value = useMemo(() => ({ mode, setMode }), [mode, setMode]);
  const style = useMemo(() => vars(themeTokens[mode]), [mode]);

  return (
    <ThemeContext.Provider value={value}>
      <View key={mode} className="flex-1" style={style}>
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

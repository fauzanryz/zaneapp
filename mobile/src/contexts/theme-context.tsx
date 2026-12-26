import { colorScheme, vars } from 'nativewind';
import { createContext, useContext, useEffect, useMemo } from 'react';
import { View } from 'react-native';

import { themeTokens, type AppThemeMode } from '@/lib/app-theme';

type ThemeContextValue = {
  mode: AppThemeMode;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function AppThemeProvider({ children }: React.PropsWithChildren) {
  useEffect(() => {
    colorScheme.set('light');
  }, []);

  const value = useMemo<ThemeContextValue>(() => ({ mode: 'light' }), []);
  const style = useMemo(() => vars(themeTokens.light), []);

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

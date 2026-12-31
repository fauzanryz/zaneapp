import { DefaultTheme } from 'expo-router';

import { useAppTheme } from '@/contexts/theme-context';
import { appColors, type AppThemeMode } from '@/lib/app-theme';

export function useAppColorScheme(): AppThemeMode {
  return useAppTheme().mode;
}

function buildNavigationTheme(mode: AppThemeMode) {
  const colors = appColors[mode];
  return {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const NAV_THEME = {
  light: buildNavigationTheme('light'),
  dark: buildNavigationTheme('dark'),
} satisfies Record<AppThemeMode, ReturnType<typeof buildNavigationTheme>>;

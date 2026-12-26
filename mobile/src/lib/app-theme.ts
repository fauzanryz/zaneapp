export type AppThemeMode = 'light';

export type AppColors = {
  text: string;
  background: string;
  card: string;
  secondary: string;
  textSecondary: string;
  primary: string;
  primaryForeground: string;
  border: string;
  destructive: string;
  success: string;
  successForeground: string;
};

export const appColors: Record<AppThemeMode, AppColors> = {
  light: {
    text: '#0a0a0a',
    background: '#ffffff',
    card: '#f2f2f2',
    secondary: '#f2f2f2',
    textSecondary: '#6b7280',
    primary: '#0a0a0a',
    primaryForeground: '#ffffff',
    border: '#e5e5e5',
    destructive: '#b91c1c',
    success: '#0a0a0a',
    successForeground: '#ffffff',
  },
};

export const themeTokens: Record<AppThemeMode, Record<`--${string}`, string>> = {
  light: {
    '--background': '0 0% 100%',
    '--foreground': '0 0% 4%',
    '--card': '0 0% 95%',
    '--card-foreground': '0 0% 4%',
    '--popover': '0 0% 100%',
    '--popover-foreground': '0 0% 4%',
    '--primary': '0 0% 4%',
    '--primary-foreground': '0 0% 100%',
    '--secondary': '0 0% 95%',
    '--secondary-foreground': '0 0% 4%',
    '--muted': '0 0% 95%',
    '--muted-foreground': '220 9% 46%',
    '--accent': '0 0% 91%',
    '--accent-foreground': '0 0% 4%',
    '--destructive': '0 74% 42%',
    '--destructive-foreground': '0 0% 100%',
    '--border': '0 0% 90%',
    '--input': '240 5% 84%',
    '--ring': '0 0% 4%',
    '--success': '0 0% 4%',
    '--success-foreground': '0 0% 100%',
  },
};

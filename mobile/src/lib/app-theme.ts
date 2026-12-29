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
  brand: string;
  brandForeground: string;
};

export const appColors: Record<AppThemeMode, AppColors> = {
  light: {
    text: '#0a0a0a',
    background: '#f5f6f8',
    card: '#ffffff',
    secondary: '#f0f1f4',
    textSecondary: '#6b7280',
    primary: '#0a0a0a',
    primaryForeground: '#ffffff',
    border: '#e6e8ec',
    destructive: '#b91c1c',
    success: '#0a0a0a',
    successForeground: '#ffffff',
    brand: '#1a56db',
    brandForeground: '#ffffff',
  },
};

export const themeTokens: Record<AppThemeMode, Record<`--${string}`, string>> = {
  light: {
    '--background': '220 18% 97%',
    '--foreground': '0 0% 4%',
    '--card': '0 0% 100%',
    '--card-foreground': '0 0% 4%',
    '--popover': '0 0% 100%',
    '--popover-foreground': '0 0% 4%',
    '--primary': '0 0% 4%',
    '--primary-foreground': '0 0% 100%',
    '--secondary': '225 15% 95%',
    '--secondary-foreground': '0 0% 4%',
    '--muted': '225 15% 95%',
    '--muted-foreground': '220 9% 46%',
    '--accent': '220 14% 91%',
    '--accent-foreground': '0 0% 4%',
    '--destructive': '0 74% 42%',
    '--destructive-foreground': '0 0% 100%',
    '--border': '220 14% 91%',
    '--input': '217 12% 87%',
    '--ring': '221 79% 48%',
    '--success': '0 0% 4%',
    '--success-foreground': '0 0% 100%',
    '--brand': '221 79% 48%',
    '--brand-foreground': '0 0% 100%',
  },
};

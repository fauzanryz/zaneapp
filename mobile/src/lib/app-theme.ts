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
  highlight: string;
  highlightForeground: string;
};

export const appColors: Record<AppThemeMode, AppColors> = {
  light: {
    text: '#0F172A',
    background: '#F5F7F9',
    card: '#ffffff',
    secondary: '#EAEEF2',
    textSecondary: '#64748B',
    primary: '#233D4D',
    primaryForeground: '#ffffff',
    border: '#DCE3E9',
    destructive: '#B91C1C',
    success: '#15803D',
    successForeground: '#ffffff',
    brand: '#233D4D',
    brandForeground: '#ffffff',
    highlight: '#E08A3C',
    highlightForeground: '#ffffff',
  },
};

export const themeTokens: Record<AppThemeMode, Record<`--${string}`, string>> = {
  light: {
    '--background': '210 25% 97%',
    '--foreground': '222 47% 11%',
    '--card': '0 0% 100%',
    '--card-foreground': '222 47% 11%',
    '--popover': '0 0% 100%',
    '--popover-foreground': '222 47% 11%',
    '--primary': '204 37% 22%',
    '--primary-foreground': '0 0% 100%',
    '--secondary': '210 24% 93%',
    '--secondary-foreground': '204 37% 22%',
    '--muted': '210 24% 93%',
    '--muted-foreground': '215 16% 47%',
    '--accent': '210 24% 93%',
    '--accent-foreground': '204 37% 22%',
    '--destructive': '0 74% 42%',
    '--destructive-foreground': '0 0% 100%',
    '--border': '208 23% 89%',
    '--input': '210 23% 87%',
    '--ring': '204 37% 22%',
    '--success': '142 70% 29%',
    '--success-foreground': '0 0% 100%',
    '--brand': '204 37% 22%',
    '--brand-foreground': '0 0% 100%',
    '--highlight': '29 73% 56%',
    '--highlight-foreground': '0 0% 100%',
  },
};

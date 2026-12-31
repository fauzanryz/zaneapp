export type AppThemeMode = 'light' | 'dark';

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
    text: '#1F2933',
    background: '#F1F3F6',
    card: '#FFFFFF',
    secondary: '#EEF1F4',
    textSecondary: '#636E7B',
    primary: '#0F2F52',
    primaryForeground: '#FFFFFF',
    border: '#E2E5E9',
    destructive: '#8E2434',
    success: '#1E5678',
    successForeground: '#FFFFFF',
    brand: '#0F2F52',
    brandForeground: '#FFFFFF',
    highlight: '#2C5478',
    highlightForeground: '#FFFFFF',
  },
  dark: {
    text: '#E8EDF2',
    background: '#0E1319',
    card: '#151C24',
    secondary: '#1E2731',
    textSecondary: '#94A3B0',
    primary: '#9EC3E0',
    primaryForeground: '#0E1319',
    border: '#26303B',
    destructive: '#E38F9B',
    success: '#7FB6D6',
    successForeground: '#0E1319',
    brand: '#1B4A73',
    brandForeground: '#FFFFFF',
    highlight: '#7FB0D0',
    highlightForeground: '#0E1319',
  },
};

export const themeTokens: Record<AppThemeMode, Record<`--${string}`, string>> = {
  light: {
    '--background': '216 22% 95%',
    '--foreground': '210 24% 16%',
    '--card': '0 0% 100%',
    '--card-foreground': '210 24% 16%',
    '--popover': '0 0% 100%',
    '--popover-foreground': '210 24% 16%',
    '--primary': '211 69% 19%',
    '--primary-foreground': '0 0% 100%',
    '--secondary': '210 21% 95%',
    '--secondary-foreground': '211 69% 19%',
    '--muted': '210 21% 95%',
    '--muted-foreground': '212 11% 44%',
    '--accent': '210 40% 94%',
    '--accent-foreground': '211 69% 19%',
    '--destructive': '351 60% 35%',
    '--destructive-foreground': '0 0% 100%',
    '--border': '214 14% 90%',
    '--input': '213 17% 87%',
    '--ring': '208 46% 32%',
    '--success': '203 60% 29%',
    '--success-foreground': '0 0% 100%',
    '--brand': '211 69% 19%',
    '--brand-foreground': '0 0% 100%',
    '--highlight': '208 46% 32%',
    '--highlight-foreground': '0 0% 100%',
  },
  dark: {
    '--background': '215 30% 8%',
    '--foreground': '210 25% 92%',
    '--card': '215 25% 11%',
    '--card-foreground': '210 25% 92%',
    '--popover': '215 25% 11%',
    '--popover-foreground': '210 25% 92%',
    '--primary': '205 50% 75%',
    '--primary-foreground': '215 30% 8%',
    '--secondary': '215 20% 16%',
    '--secondary-foreground': '210 25% 92%',
    '--muted': '215 20% 16%',
    '--muted-foreground': '213 12% 65%',
    '--accent': '212 25% 20%',
    '--accent-foreground': '210 25% 92%',
    '--destructive': '353 60% 73%',
    '--destructive-foreground': '215 30% 8%',
    '--border': '215 18% 20%',
    '--input': '215 18% 25%',
    '--ring': '205 50% 65%',
    '--success': '203 50% 67%',
    '--success-foreground': '215 30% 8%',
    '--brand': '208 45% 28%',
    '--brand-foreground': '0 0% 100%',
    '--highlight': '205 50% 65%',
    '--highlight-foreground': '215 30% 8%',
  },
};

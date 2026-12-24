export type AppThemeMode = 'dark' | 'light';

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
  dark: {
    text: '#efe9de',
    background: '#121110',
    card: '#1c1a18',
    secondary: '#262421',
    textSecondary: '#a39a8c',
    primary: '#e0a458',
    primaryForeground: '#1a1206',
    border: '#34312c',
    destructive: '#e5484d',
    success: '#4cc38a',
    successForeground: '#06170f',
  },
  light: {
    text: '#1f1b16',
    background: '#f7f4ee',
    card: '#fdfbf7',
    secondary: '#efe9df',
    textSecondary: '#6f6559',
    primary: '#a4570c',
    primaryForeground: '#fffaf2',
    border: '#ddd6c8',
    destructive: '#dc2626',
    success: '#15803d',
    successForeground: '#f3fff8',
  },
};

export const themeTokens: Record<AppThemeMode, Record<`--${string}`, string>> = {
  dark: {
    '--background': '30 6% 7%',
    '--foreground': '39 35% 90%',
    '--card': '30 8% 10%',
    '--card-foreground': '39 35% 90%',
    '--popover': '36 7% 13%',
    '--popover-foreground': '39 35% 90%',
    '--primary': '34 69% 61%',
    '--primary-foreground': '36 62% 6%',
    '--secondary': '36 7% 14%',
    '--secondary-foreground': '39 35% 90%',
    '--muted': '36 7% 13%',
    '--muted-foreground': '37 11% 59%',
    '--accent': '34 8% 17%',
    '--accent-foreground': '39 35% 90%',
    '--destructive': '358 75% 59%',
    '--destructive-foreground': '0 68% 6%',
    '--border': '38 8% 19%',
    '--input': '37 7% 22%',
    '--ring': '34 69% 61%',
    '--success': '151 50% 53%',
    '--success-foreground': '152 59% 6%',
  },
  light: {
    '--background': '40 36% 95%',
    '--foreground': '33 17% 10%',
    '--card': '40 60% 98%',
    '--card-foreground': '33 17% 10%',
    '--popover': '40 60% 98%',
    '--popover-foreground': '33 17% 10%',
    '--primary': '30 86% 35%',
    '--primary-foreground': '37 100% 97%',
    '--secondary': '37 33% 91%',
    '--secondary-foreground': '33 17% 10%',
    '--muted': '39 32% 91%',
    '--muted-foreground': '33 11% 39%',
    '--accent': '39 29% 87%',
    '--accent-foreground': '33 17% 10%',
    '--destructive': '0 72% 51%',
    '--destructive-foreground': '0 100% 98%',
    '--border': '40 24% 83%',
    '--input': '40 22% 79%',
    '--ring': '30 86% 35%',
    '--success': '142 72% 29%',
    '--success-foreground': '145 100% 98%',
  },
};

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#F7F7F7',
    background: '#0F172A',
    backgroundElement: '#121212',
    backgroundSelected: '#262626',
    textSecondary: '#A8A8A8',
    primary: '#F7F7F7',
    border: '#303030',
  },
  dark: {
    text: '#F7F7F7',
    background: '#0F172A',
    backgroundElement: '#121212',
    backgroundSelected: '#262626',
    textSecondary: '#A8A8A8',
    primary: '#F7F7F7',
    border: '#303030',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

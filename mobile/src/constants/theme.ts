import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1F2933',
    background: '#F1F3F6',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#EAF0F6',
    textSecondary: '#636E7B',
    primary: '#0F2F52',
    border: '#E2E5E9',
  },
  dark: {
    text: '#F7F7F8',
    background: '#0F2F52',
    backgroundElement: '#163A60',
    backgroundSelected: '#2C5478',
    textSecondary: '#B7C6D5',
    primary: '#F7F7F8',
    border: '#2C5478',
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

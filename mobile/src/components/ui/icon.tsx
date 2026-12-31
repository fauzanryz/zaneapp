import { type ComponentProps } from 'react';
import { Platform, Text, useColorScheme, View } from 'react-native';
import { useFonts } from 'expo-font';
import { SymbolView as ExpoSymbolView } from 'expo-symbols';
import regular from 'expo-symbols/androidWeights/regular';
import { MaterialSymbols_400Regular_Filled } from '@expo-google-fonts/material-symbols/400Regular_Filled';

import { ANDROID_GLYPHS } from '@/components/ui/icon-glyphs';

type SymbolViewProps = ComponentProps<typeof ExpoSymbolView> & { filled?: boolean };

const FILLED_NAME = 'MaterialSymbols_400Regular_Filled';

const DARK_TINT_MAP: Record<string, string> = {
  '#1F2933': '#E8EDF2',
  '#636E7B': '#94A3B0',
  '#0F2F52': '#9EC3E0',
  '#2C5478': '#7FB0D0',
  '#1E5678': '#7FB0D0',
  '#8E2434': '#E38F9B',
  '#9AA4AE': '#94A3B0',
  '#E2E5E9': '#3A4753',
};

function resolveTint(tintColor: SymbolViewProps['tintColor'], isDark: boolean) {
  if (!isDark || typeof tintColor !== 'string') {
    return tintColor;
  }
  return DARK_TINT_MAP[tintColor.toUpperCase()] ?? tintColor;
}

function AndroidSymbol({ filled, ...props }: SymbolViewProps) {
  const [loaded] = useFonts({ [regular.name]: regular.font });
  const [filledLoaded] = useFonts({ [FILLED_NAME]: MaterialSymbols_400Regular_Filled });
  const name = props.name as unknown as { android?: string } | string | undefined;
  const androidKey = typeof name === 'string' ? name : name?.android;
  const glyph = androidKey ? ANDROID_GLYPHS[androidKey] : undefined;
  if (!glyph) {
    return <ExpoSymbolView {...props} />;
  }
  const size = props.size ?? 24;
  const { style } = props;
  const useFilled = Boolean(filled) && filledLoaded;
  const ready = useFilled || loaded;
  return (
    <View
      style={[
        { width: size, height: size, alignItems: 'center', justifyContent: 'center' },
        style as never,
      ]}>
      {ready ? (
        <Text
          aria-hidden
          allowFontScaling={false}
          style={{
            width: size,
            height: size,
            fontFamily: useFilled ? FILLED_NAME : regular.name,
            fontSize: size,
            lineHeight: size,
            color: props.tintColor ?? '#1F2933',
            includeFontPadding: false,
            textAlign: 'center',
            textAlignVertical: 'center',
            paddingTop: 0,
          }}>
          {glyph}
        </Text>
      ) : null}
    </View>
  );
}

export function SymbolView({ filled, ...props }: SymbolViewProps) {
  const isDark = useColorScheme() === 'dark';
  const tintColor = resolveTint(props.tintColor, isDark);
  if (Platform.OS === 'android') {
    return <AndroidSymbol filled={filled} {...props} tintColor={tintColor} />;
  }
  return (
    <ExpoSymbolView
      {...(props as ComponentProps<typeof ExpoSymbolView>)}
      tintColor={tintColor}
    />
  );
}

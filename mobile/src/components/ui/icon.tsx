import { type ComponentProps } from 'react';
import { Platform, Text, View } from 'react-native';
import { useFonts } from 'expo-font';
import { SymbolView as ExpoSymbolView } from 'expo-symbols';
import regular from 'expo-symbols/androidWeights/regular';

import { ANDROID_GLYPHS } from '@/components/ui/icon-glyphs';

type SymbolViewProps = ComponentProps<typeof ExpoSymbolView>;

function AndroidSymbol(props: SymbolViewProps) {
  const [loaded] = useFonts({ [regular.name]: regular.font });
  const name = props.name as unknown as { android?: string } | string | undefined;
  const androidKey = typeof name === 'string' ? name : name?.android;
  const glyph = androidKey ? ANDROID_GLYPHS[androidKey] : undefined;
  if (!glyph) {
    return <ExpoSymbolView {...props} />;
  }
  const size = props.size ?? 24;
  const { style } = props;
  return (
    <View
      style={[
        { width: size, height: size, alignItems: 'center', justifyContent: 'center' },
        style as never,
      ]}>
      {loaded ? (
        <Text
          aria-hidden
          allowFontScaling={false}
          style={{
            width: size,
            height: size,
            fontFamily: regular.name,
            fontSize: size,
            lineHeight: size,
            color: props.tintColor ?? '#000000',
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

export function SymbolView(props: SymbolViewProps) {
  if (Platform.OS === 'android') {
    return <AndroidSymbol {...props} />;
  }
  return <ExpoSymbolView {...props} />;
}

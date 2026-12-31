import { useColorScheme, View } from 'react-native';

const fadeLayers = [120, 100, 80, 60, 40, 20];

export function AmbientBackground() {
  const isDark = useColorScheme() === 'dark';
  if (isDark) {
    return null;
  }

  return (
    <View pointerEvents="none" className="absolute inset-0 overflow-hidden">
      {fadeLayers.map((fadeHeight) => (
        <View
          key={fadeHeight}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: fadeHeight,
            backgroundColor: '#FFFFFF',
            opacity: 0.12,
          }}
        />
      ))}
    </View>
  );
}

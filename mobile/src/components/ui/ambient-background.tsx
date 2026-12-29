import { View } from 'react-native';

type BloomProps = {
  size: number;
  color: string;
  opacity: number;
  style: Record<string, number>;
};

function Circle({ size, color, opacity, style }: BloomProps) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        opacity,
        ...style,
      }}
    />
  );
}

export function AmbientBackground() {
  return (
    <View pointerEvents="none" className="absolute inset-0 overflow-hidden">
      {/* Copper glow, top right */}
      <Circle color="#E08A3C" opacity={0.06} size={560} style={{ right: -210, top: -240 }} />
      <Circle color="#E08A3C" opacity={0.08} size={420} style={{ right: -140, top: -170 }} />
      <Circle color="#E08A3C" opacity={0.1} size={280} style={{ right: -80, top: -110 }} />
      {/* Slate depth, bottom left */}
      <Circle color="#233D4D" opacity={0.05} size={460} style={{ left: -220, bottom: -190 }} />
      <Circle color="#233D4D" opacity={0.07} size={300} style={{ left: -130, bottom: -120 }} />
    </View>
  );
}

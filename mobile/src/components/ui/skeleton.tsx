import { useEffect, useState } from 'react';
import { Animated, useColorScheme, type DimensionValue } from 'react-native';

type SkeletonProps = {
  className?: string;
  width?: DimensionValue;
  height?: number;
  dark?: boolean;
};

export function Skeleton({ className, width = '100%', height = 14, dark = false }: SkeletonProps) {
  const [opacity] = useState(() => new Animated.Value(0.5));
  const isDark = useColorScheme() === 'dark';

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          opacity,
          borderRadius: height / 2,
          backgroundColor: dark
            ? 'rgba(255,255,255,0.18)'
            : isDark
              ? 'rgba(255,255,255,0.10)'
              : '#E2E5E9',
        },
      ]}
      className={className}
    />
  );
}

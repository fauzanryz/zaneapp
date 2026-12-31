import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';

import { Card } from '@/components/ui/card';
import { SymbolView } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { qiblaBearing, compassHeadingFromMagnetometer } from '@/features/prayer/qibla';

type QiblaCardProps = {
  latitude: number;
  longitude: number;
};

const CARDINAL_POINTS = [
  { label: 'U', angle: 0 },
  { label: 'T', angle: 90 },
  { label: 'S', angle: 180 },
  { label: 'B', angle: 270 },
];

export function QiblaCard({ latitude, longitude }: QiblaCardProps) {
  const bearing = qiblaBearing(latitude, longitude);
  const hasNativeSensor =
    Platform.OS !== 'web' && Boolean(requireOptionalNativeModule('ExponentMagnetometer'));
  const [heading, setHeading] = useState<number | null>(null);
  const [sensorError, setSensorError] = useState<string | null>(() => {
    if (Platform.OS === 'web' || hasNativeSensor) {
      return null;
    }
    return 'Sensor kompas belum tersedia di build ini. Build ulang dev client.';
  });

  useEffect(() => {
    if (Platform.OS === 'web' || !hasNativeSensor) {
      return;
    }
    let isMounted = true;
    let subscription: { remove: () => void } | null = null;
    void import('expo-sensors/build/Magnetometer')
      .then(async (module) => {
        const magnetometer = module.default;
        if (!isMounted) {
          return;
        }
        if (!(await magnetometer.isAvailableAsync())) {
          if (isMounted) {
            setSensorError('Perangkat ini tidak punya sensor kompas.');
          }
          return;
        }
        magnetometer.setUpdateInterval(200);
        subscription = magnetometer.addListener(({ x, y }: { x: number; y: number }) => {
          if (isMounted) {
            setHeading(compassHeadingFromMagnetometer(x, y));
          }
        });
      })
      .catch(() => {
        if (isMounted) {
          setSensorError('Sensor kompas belum tersedia di build ini. Build ulang dev client.');
        }
      });
    return () => {
      isMounted = false;
      subscription?.remove();
    };
  }, [hasNativeSensor]);

  const rotation = heading === null ? 0 : bearing - heading;

  return (
    <Card className="items-center gap-4 px-5 py-5">
      <View className="items-center gap-0.5">
        <Text className="text-[15px] font-semibold text-foreground">Arah kiblat</Text>
        <Text className="text-xs text-muted-foreground">
          {bearing.toFixed(1)}° dari utara
        </Text>
      </View>

      <View className="h-44 w-44 items-center justify-center rounded-full border border-border bg-card">
        {CARDINAL_POINTS.map((point) => {
          const radians = ((point.angle - 90) * Math.PI) / 180;
          const radius = 74;
          return (
            <Text
              className={`absolute text-[12px] font-semibold ${
                point.label === 'U' ? 'text-primary' : 'text-muted-foreground'
              }`}
              key={point.label}
              style={{
                top: 88 + radius * Math.sin(radians) - 8,
                left: 88 + radius * Math.cos(radians) - 6,
              }}>
              {point.label}
            </Text>
          );
        })}
        <View
          className="h-32 w-32 items-center justify-center"
          style={{ transform: [{ rotate: `${rotation}deg` }] }}>
          <SymbolView
            name={{ ios: 'location.north.fill', android: 'navigation', web: 'navigation' }}
            size={54}
            tintColor="#0F2F52"
          />
        </View>
      </View>

      <Text className="text-center text-xs leading-4 text-muted-foreground">
        {sensorError
          ? sensorError
          : heading === null
            ? Platform.OS === 'web'
              ? 'Sensor kompas hanya tersedia di aplikasi Android/iOS.'
              : 'Menunggu sensor kompas perangkat…'
            : 'Putar perangkat sampai panah menghadap atas. Gerakkan angka 8 bila arah tidak stabil.'}
      </Text>
    </Card>
  );
}

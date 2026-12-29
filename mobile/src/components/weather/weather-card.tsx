import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { SymbolView } from '@/components/ui/icon';

import { ListCard } from '@/components/list-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { formatTemperature, type WeatherKind } from '@/features/weather/weather-domain';
import { loadWeatherNow, type WeatherNow } from '@/features/weather/weather-service';

type SymbolName = React.ComponentProps<typeof SymbolView>['name'];

type WeatherCardProps = {
  latitude: number;
  longitude: number;
  prayer?: {
    title: string;
    subtitle?: string;
    onPress: () => void;
  };
};

const weatherIcons: Record<WeatherKind, SymbolName> = {
  clear: { ios: 'sun.max', android: 'wb_sunny', web: 'wb_sunny' },
  partly: { ios: 'cloud.sun', android: 'partly_cloudy_day', web: 'partly_cloudy_day' },
  cloud: { ios: 'cloud', android: 'cloud', web: 'cloud' },
  fog: { ios: 'cloud.fog', android: 'foggy', web: 'foggy' },
  drizzle: { ios: 'cloud.drizzle', android: 'grain', web: 'grain' },
  rain: { ios: 'cloud.rain', android: 'rainy', web: 'rainy' },
  snow: { ios: 'cloud.snow', android: 'weather_snowy', web: 'weather_snowy' },
  storm: { ios: 'cloud.bolt.rain', android: 'thunderstorm', web: 'thunderstorm' },
};

export function WeatherCard({ latitude, longitude, prayer }: WeatherCardProps) {
  const [weather, setWeather] = useState<WeatherNow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  function fetchWeather(request: number) {
    return loadWeatherNow(latitude, longitude)
      .then((data) => {
        if (request === requestId.current) {
          setWeather(data);
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (request === requestId.current) {
          setWeather(null);
          setError(loadError instanceof Error ? loadError.message : 'Cuaca gagal dimuat.');
        }
      })
      .finally(() => {
        if (request === requestId.current) {
          setIsLoading(false);
        }
      });
  }

  useEffect(() => {
    const request = ++requestId.current;
    void fetchWeather(request);
    return () => {
      requestId.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latitude, longitude]);

  function retry() {
    const request = ++requestId.current;
    setIsLoading(true);
    setError(null);
    void fetchWeather(request);
  }

  return (
    <ListCard>
      <View className="flex-row items-center">
        <Pressable
          accessibilityLabel={error ? 'Coba muat cuaca lagi' : 'Cuaca saat ini'}
          accessibilityRole={error ? 'button' : undefined}
          className="flex-1 flex-row items-center gap-2.5 px-4 py-3 active:scale-[0.97] active:opacity-75"
          disabled={!error}
          onPress={retry}>
          <SymbolView
            name={
              isLoading
                ? { ios: 'cloud', android: 'cloud', web: 'cloud' }
                : error
                  ? { ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' }
                  : weatherIcons[weather?.kind ?? 'cloud']
            }
            size={20}
            tintColor={error ? '#B91C1C' : '#0F172A'}
          />
          {isLoading ? (
            <Skeleton height={14} width={84} />
          ) : error ? (
            <Text className="text-[13px] text-destructive">Cuaca gagal · ketuk</Text>
          ) : weather ? (
            <Text className="text-[13px] font-medium text-foreground" numberOfLines={1}>
              {formatTemperature(weather.temperatureC)} · {weather.label}
            </Text>
          ) : null}
        </Pressable>

        {prayer ? (
          <Pressable
            accessibilityLabel={`Jadwal salat: ${prayer.title}`}
            accessibilityRole="button"
            className="flex-1 flex-row items-center justify-end gap-2 border-l border-border px-4 py-3 active:scale-[0.97] active:opacity-75"
            onPress={prayer.onPress}>
            <SymbolView
              name={{ ios: 'moon.stars', android: 'dark_mode', web: 'dark_mode' }}
              size={18}
              tintColor="#0F172A"
            />
            <View className="min-w-0 items-end">
              <Text className="text-[13px] font-medium text-foreground" numberOfLines={1}>
                {prayer.title}
              </Text>
              {prayer.subtitle ? (
                <Text className="text-[12px] text-muted-foreground" numberOfLines={1}>
                  {prayer.subtitle}
                </Text>
              ) : null}
            </View>
          </Pressable>
        ) : null}
      </View>
    </ListCard>
  );
}

import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { ListCard, ListRow } from '@/components/list-card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatTemperature, type WeatherKind } from '@/features/weather/weather-domain';
import { loadWeatherNow, type WeatherNow } from '@/features/weather/weather-service';

import { Text } from '@/components/ui/text';
type WeatherCardProps = {
  latitude: number;
  longitude: number;
};

type SymbolName = React.ComponentProps<typeof SymbolView>['name'];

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

export function WeatherCard({ latitude, longitude }: WeatherCardProps) {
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
      {isLoading ? (
        <View className="flex-row items-center gap-3 px-4 py-3">
          <Skeleton height={36} width={36} />
          <View className="flex-1 gap-1.5">
            <Skeleton width="30%" height={10} />
            <Skeleton width="55%" />
          </View>
        </View>
      ) : error ? (
        <ListRow
          accessibilityLabel="Coba muat cuaca lagi"
          divider={false}
          leading={
            <SymbolView
              name={{ ios: 'exclamationmark.triangle', android: 'warning', web: 'warning' }}
              size={18}
              tintColor="#b91c1c"
            />
          }
          onPress={retry}
          subtitle={`${error} Ketuk untuk coba lagi.`}
          title="Cuaca"
        />
      ) : weather ? (
        <ListRow
          divider={false}
          leading={<SymbolView name={weatherIcons[weather.kind]} size={18} tintColor="#0a0a0a" />}
          right={
            <Text className="text-xs text-muted-foreground">
              {Math.round(weather.humidityPercent)}% · {Math.round(weather.windKph)} km/j
            </Text>
          }
          subtitle="Cuaca"
          title={`${formatTemperature(weather.temperatureC)} · ${weather.label}`}
        />
      ) : null}
    </ListCard>
  );
}

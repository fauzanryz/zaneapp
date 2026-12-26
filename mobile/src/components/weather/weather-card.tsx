import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { formatTemperature } from '@/features/weather/weather-domain';
import { loadWeatherNow, type WeatherNow } from '@/features/weather/weather-service';

type WeatherCardProps = {
  latitude: number;
  longitude: number;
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
          setError(
            loadError instanceof Error ? loadError.message : 'Cuaca gagal dimuat. Coba lagi.'
          );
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
    <Card variant="subtle" className="gap-2 px-4 py-4">
      {isLoading ? (
        <View className="flex-row items-center gap-3">
          <ActivityIndicator />
          <Text className="text-sm text-muted-foreground">Memuat cuaca...</Text>
        </View>
      ) : error ? (
        <View className="gap-3">
          <Notice message={error} tone="error" />
          <Button onPress={retry} size="sm" variant="outline">
            <Text className="text-foreground">Coba lagi</Text>
          </Button>
        </View>
      ) : weather ? (
        <>
          <View className="flex-row items-baseline justify-between gap-3">
            <Text className="text-[32px] font-semibold leading-9 tracking-[-0.02em] text-foreground">
              {formatTemperature(weather.temperatureC)}
            </Text>
            <Text className="text-sm font-medium text-foreground">{weather.label}</Text>
          </View>
          <Text className="text-xs text-muted-foreground">
            Lembap {Math.round(weather.humidityPercent)}% · Angin {Math.round(weather.windKph)} km/j
            · Koordinat dikirim ke Open-Meteo
          </Text>
        </>
      ) : null}
    </Card>
  );
}

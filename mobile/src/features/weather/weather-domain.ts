export type WeatherKind =
  | 'clear'
  | 'partly'
  | 'cloud'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm';

export type WeatherDescription = {
  kind: WeatherKind;
  label: string;
};

export function describeWeatherCode(code: number): WeatherDescription {
  if (code === 0) return { kind: 'clear', label: 'Cerah' };
  if (code === 1) return { kind: 'partly', label: 'Sebagian cerah' };
  if (code === 2) return { kind: 'cloud', label: 'Berawan' };
  if (code === 3) return { kind: 'cloud', label: 'Mendung' };
  if (code === 45 || code === 48) return { kind: 'fog', label: 'Berkabut' };
  if ([51, 53, 55, 56, 57].includes(code)) return { kind: 'drizzle', label: 'Gerimis' };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { kind: 'rain', label: 'Hujan' };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { kind: 'snow', label: 'Salju' };
  if ([95, 96, 99].includes(code)) return { kind: 'storm', label: 'Badai petir' };
  return { kind: 'cloud', label: 'Cuaca tidak diketahui' };
}

export function formatTemperature(value: number) {
  return `${Math.round(value)}°C`;
}

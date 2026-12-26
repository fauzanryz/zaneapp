import { describeWeatherCode, type WeatherKind } from '@/features/weather/weather-domain';

const WEATHER_TIMEOUT_MS = 10_000;

export type WeatherNow = {
  temperatureC: number;
  humidityPercent: number;
  windKph: number;
  code: number;
  label: string;
  kind: WeatherKind;
};

function readNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export async function loadWeatherNow(latitude: number, longitude: number): Promise<WeatherNow> {
  const url =
    'https://api.open-meteo.com/v1/forecast' +
    `?latitude=${latitude.toFixed(3)}&longitude=${longitude.toFixed(3)}` +
    '&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), WEATHER_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } catch {
    const timedOut = controller.signal.aborted;
    throw new Error(
      timedOut ? 'Cuaca terlalu lama dimuat. Coba lagi.' : 'Cuaca gagal diambil. Periksa koneksi.'
    );
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new Error('Layanan cuaca sedang tidak tersedia. Coba lagi nanti.');
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error('Jawaban layanan cuaca tidak dapat dibaca.');
  }

  const current =
    typeof body === 'object' && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>).current
      : null;
  const record =
    typeof current === 'object' && current !== null && !Array.isArray(current)
      ? (current as Record<string, unknown>)
      : null;
  const temperatureC = record ? readNumber(record.temperature_2m) : null;
  const humidityPercent = record ? readNumber(record.relative_humidity_2m) : null;
  const windKph = record ? readNumber(record.wind_speed_10m) : null;
  const code = record ? readNumber(record.weather_code) : null;

  if (
    temperatureC === null ||
    humidityPercent === null ||
    windKph === null ||
    code === null
  ) {
    throw new Error('Data cuaca dari layanan tidak lengkap.');
  }

  const description = describeWeatherCode(code);
  return {
    temperatureC,
    humidityPercent,
    windKph,
    code,
    label: description.label,
    kind: description.kind,
  };
}

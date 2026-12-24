import { useEffect, useState, type FormEvent } from 'react'
import './App.css'

const API_URL = 'https://api.aladhan.com/v1/timingsByCity'
const GEOCODING_API_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const FORECAST_API_URL = 'https://api.open-meteo.com/v1/forecast'
const WEATHER_VARIABLES = 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m'
const PRAYERS = [
  { key: 'Fajr', name: 'Subuh', arabic: 'الفجر' },
  { key: 'Dhuhr', name: 'Dzuhur', arabic: 'الظهر' },
  { key: 'Asr', name: 'Ashar', arabic: 'العصر' },
  { key: 'Maghrib', name: 'Maghrib', arabic: 'المغرب' },
  { key: 'Isha', name: 'Isya', arabic: 'العشاء' },
] as const
const INDONESIAN_MONTHS: Record<string, string> = {
  Jan: 'Januari',
  Feb: 'Februari',
  Mar: 'Maret',
  Apr: 'April',
  May: 'Mei',
  Jun: 'Juni',
  Jul: 'Juli',
  Aug: 'Agustus',
  Sep: 'September',
  Oct: 'Oktober',
  Nov: 'November',
  Dec: 'Desember',
}

interface PrayerSchedule {
  timings: Record<string, string>
  date: {
    readable: string
    hijri?: {
      day: string
      month: { en: string }
      year: string
    }
  }
  meta?: { timezone?: string }
}

interface AladhanResponse {
  code: number
  data: PrayerSchedule
}

interface GeocodingResult {
  name: string
  country: string
  latitude: number
  longitude: number
}

interface GeocodingResponse {
  results?: GeocodingResult[]
}

interface CurrentWeather {
  temperature_2m: number
  relative_humidity_2m: number
  apparent_temperature: number
  is_day: number
  weather_code: number
  wind_speed_10m: number
}

interface ForecastResponse {
  current: CurrentWeather
}

interface WeatherLocation {
  city: string
  country: string
  current: CurrentWeather
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function formatApiDate(readable: string) {
  const [day, month, year] = readable.split(' ')
  if (!day || !month || !year) return readable
  return `${day} ${INDONESIAN_MONTHS[month] ?? month} ${year}`
}

function isAladhanResponse(value: unknown): value is AladhanResponse {
  if (typeof value !== 'object' || value === null || !('code' in value) || !('data' in value)) {
    return false
  }

  const response = value as { code: unknown; data: unknown }
  if (response.code !== 200 || typeof response.data !== 'object' || response.data === null) {
    return false
  }

  const data = response.data as { timings?: unknown; date?: unknown }
  if (typeof data.timings !== 'object' || data.timings === null || typeof data.date !== 'object' || data.date === null) {
    return false
  }

  const timings = data.timings as Record<string, unknown>
  const date = data.date as { readable?: unknown }
  return PRAYERS.every(({ key }) => typeof timings[key] === 'string') && typeof date.readable === 'string'
}

function isGeocodingResponse(value: unknown): value is GeocodingResponse {
  if (!isRecord(value)) return false
  if (!('results' in value)) return true
  if (!Array.isArray(value.results)) return false
  return value.results.every((place: unknown) =>
    isRecord(place)
    && typeof place.name === 'string'
    && typeof place.country === 'string'
    && typeof place.latitude === 'number'
    && typeof place.longitude === 'number',
  )
}

function isForecastResponse(value: unknown): value is ForecastResponse {
  if (!isRecord(value) || !isRecord(value.current)) return false
  const { current } = value
  return typeof current.temperature_2m === 'number'
    && typeof current.relative_humidity_2m === 'number'
    && typeof current.apparent_temperature === 'number'
    && typeof current.is_day === 'number'
    && typeof current.weather_code === 'number'
    && typeof current.wind_speed_10m === 'number'
}

function getWeatherDescription(code: number) {
  if (code === 0) return 'Cerah'
  if (code === 1) return 'Umumnya cerah'
  if (code === 2) return 'Cerah berawan'
  if (code === 3) return 'Berawan'
  if (code === 45 || code === 48) return 'Berkabut'
  if ([51, 53, 55, 56, 57].includes(code)) return 'Gerimis'
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Hujan'
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Salju'
  if ([95, 96, 99].includes(code)) return 'Badai petir'
  return 'Kondisi cuaca'
}

function getWeatherSymbol(code: number, isDay: number) {
  if (code === 0 || code === 1) return isDay ? '☀' : '☾'
  if (code === 2) return '⛅'
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return '☂'
  if ([95, 96, 99].includes(code)) return 'ϟ'
  return '☁'
}

function App() {
  const [cityInput, setCityInput] = useState('Jakarta')
  const [countryInput, setCountryInput] = useState('Indonesia')
  const [location, setLocation] = useState({ city: 'Jakarta', country: 'Indonesia' })
  const [schedule, setSchedule] = useState<PrayerSchedule | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [weather, setWeather] = useState<WeatherLocation | null>(null)
  const [weatherLoading, setWeatherLoading] = useState(true)
  const [weatherError, setWeatherError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams({
      city: location.city,
      country: location.country,
      method: '20',
    })

    async function fetchSchedule() {
      setLoading(true)
      setError('')
      try {
        const response = await fetch(`${API_URL}?${params.toString()}`, { signal: controller.signal })
        if (!response.ok) {
          throw new Error(`Server API merespons dengan status ${response.status}.`)
        }

        const result: unknown = await response.json()
        if (!isAladhanResponse(result)) {
          throw new Error('Data jadwal dari API tidak sesuai format yang diharapkan.')
        }
        setSchedule(result.data)
      } catch (requestError) {
        if (controller.signal.aborted) return
        setError(requestError instanceof Error ? requestError.message : 'Jadwal belum bisa dimuat. Coba lagi.')
        setSchedule(null)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void fetchSchedule()
    return () => controller.abort()
  }, [location])

  useEffect(() => {
    const controller = new AbortController()

    async function fetchWeather() {
      setWeatherLoading(true)
      setWeatherError('')
      try {
        const geocodingParams = new URLSearchParams({
          name: `${location.city}, ${location.country}`,
          count: '10',
          language: 'en',
          format: 'json',
        })
        const geocodingResponse = await fetch(`${GEOCODING_API_URL}?${geocodingParams.toString()}`, {
          signal: controller.signal,
        })
        if (!geocodingResponse.ok) {
          throw new Error(`Pencarian lokasi gagal dengan status ${geocodingResponse.status}.`)
        }

        const geocodingResult: unknown = await geocodingResponse.json()
        if (!isGeocodingResponse(geocodingResult)) {
          throw new Error('Data lokasi dari Open-Meteo tidak sesuai format yang diharapkan.')
        }
        const place = geocodingResult.results?.[0]
        if (!place) {
          throw new Error('Kota tidak ditemukan. Coba nama kota dan negara dalam bahasa Inggris.')
        }

        const forecastParams = new URLSearchParams({
          latitude: String(place.latitude),
          longitude: String(place.longitude),
          current: WEATHER_VARIABLES,
          timezone: 'auto',
        })
        const forecastResponse = await fetch(`${FORECAST_API_URL}?${forecastParams.toString()}`, {
          signal: controller.signal,
        })
        if (!forecastResponse.ok) {
          throw new Error(`Data cuaca gagal dimuat dengan status ${forecastResponse.status}.`)
        }

        const forecastResult: unknown = await forecastResponse.json()
        if (!isForecastResponse(forecastResult)) {
          throw new Error('Data cuaca dari Open-Meteo tidak sesuai format yang diharapkan.')
        }
        setWeather({ city: place.name, country: place.country, current: forecastResult.current })
      } catch (requestError) {
        if (controller.signal.aborted) return
        setWeatherError(requestError instanceof Error ? requestError.message : 'Cuaca belum bisa dimuat. Coba lagi.')
        setWeather(null)
      } finally {
        if (!controller.signal.aborted) setWeatherLoading(false)
      }
    }

    void fetchWeather()
    return () => controller.abort()
  }, [location])

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const city = cityInput.trim()
    const country = countryInput.trim()
    if (city && country) setLocation({ city, country })
  }

  const hijriDate = schedule?.date.hijri
  const displayDate = schedule ? formatApiDate(schedule.date.readable) : ''

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="#beranda" aria-label="ZaneApp, beranda">
          <span className="brand-mark" aria-hidden="true">☾</span>
          <span>Zane<span className="brand-light">App</span></span>
        </a>
      </header>

      <section className="hero" id="beranda">
        <div className="hero-copy">
          <p className="eyebrow"><span className="live-dot" /> WAKTU SALAT HARI INI</p>
          <h1>Jeda sejenak,<br /><span>ingat yang utama.</span></h1>
          <p className="hero-description">Temukan waktu salat di kotamu. Sederhana dulu, semoga jadi awal yang baik.</p>
        </div>
        <div className="moon-art" aria-hidden="true">
          <span className="moon">☾</span>
          <span className="star star-one">✦</span>
          <span className="star star-two">✳</span>
          <span className="moon-caption">hari ini<br />lebih tenang</span>
        </div>
      </section>

      <section className="schedule-panel" aria-labelledby="schedule-title">
        <div className="schedule-heading">
          <div>
            <p className="section-kicker">JADWAL HARIAN</p>
            <h2 id="schedule-title">{location.city}, {location.country}</h2>
            <p className="date-line">
              {loading ? 'Memuat jadwal...' : displayDate}
              {hijriDate && <span> · {hijriDate.day} {hijriDate.month.en} {hijriDate.year} H</span>}
            </p>
          </div>
          <span className="location-icon" aria-hidden="true">⌖</span>
        </div>

        <form className="location-form" onSubmit={handleSearch}>
          <label>
            <span>Kota</span>
            <input
              aria-label="Kota"
              value={cityInput}
              onChange={(event) => setCityInput(event.target.value)}
              placeholder="Contoh: Bandung"
              required
            />
          </label>
          <label>
            <span>Negara</span>
            <input
              aria-label="Negara"
              value={countryInput}
              onChange={(event) => setCountryInput(event.target.value)}
              placeholder="Contoh: Indonesia"
              required
            />
          </label>
          <button type="submit" disabled={loading}>
            {loading ? 'Memuat...' : 'Cari jadwal'} <span aria-hidden="true">→</span>
          </button>
        </form>

        {error && (
          <div className="error-message" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => setLocation({ ...location })}>Coba lagi</button>
          </div>
        )}

        <div className="prayer-grid" aria-live="polite">
          {PRAYERS.map((prayer, index) => (
            <article className={`prayer-card${index === 0 ? ' first-prayer' : ''}`} key={prayer.key}>
              <span className="prayer-arabic" lang="ar" dir="rtl">{prayer.arabic}</span>
              <span className="prayer-name">{prayer.name}</span>
              <strong className="prayer-time">
                {loading ? '--:--' : schedule?.timings[prayer.key]?.split(' ')[0] ?? '--:--'}
              </strong>
            </article>
          ))}
        </div>
        <p className="calculation-note">Metode perhitungan: Singapore (method 20) · Cocokkan dengan jadwal resmi setempat.</p>
      </section>

      <section className="weather-panel" aria-labelledby="weather-title" aria-live="polite">
        <div className="weather-heading">
          <div>
            <p className="section-kicker">CUACA SEKARANG</p>
            <h2 id="weather-title">{weather ? `${weather.city}, ${weather.country}` : location.city}</h2>
          </div>
          {weather && (
            <span className="weather-symbol" aria-hidden="true">
              {getWeatherSymbol(weather.current.weather_code, weather.current.is_day)}
            </span>
          )}
        </div>
        {weatherLoading && <p className="weather-message">Memuat informasi cuaca...</p>}
        {weatherError && (
          <div className="weather-error" role="alert">
            <span>{weatherError}</span>
            <button type="button" onClick={() => setLocation({ ...location })}>Coba lagi</button>
          </div>
        )}
        {weather && !weatherLoading && (
          <div className="weather-content">
            <div className="weather-current">
              <strong className="weather-temperature">{Math.round(weather.current.temperature_2m)}°</strong>
              <span className="weather-condition">{getWeatherDescription(weather.current.weather_code)}</span>
            </div>
            <div className="weather-details">
              <div><span>Terasa seperti</span><strong>{Math.round(weather.current.apparent_temperature)}°C</strong></div>
              <div><span>Kelembapan</span><strong>{weather.current.relative_humidity_2m}%</strong></div>
              <div><span>Angin</span><strong>{Math.round(weather.current.wind_speed_10m)} km/j</strong></div>
            </div>
          </div>
        )}
      </section>

      <footer className="footer">
        <span>ZaneApp <span className="footer-dot">·</span> jadwal salat harian</span>
        <span>
          Data:{' '}
          <a href="https://aladhan.com/prayer-times-api" target="_blank" rel="noreferrer">AlAdhan</a>
          {' · '}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
        </span>
      </footer>
    </main>
  )
}

export default App

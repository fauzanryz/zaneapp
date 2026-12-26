import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';

import { getSupabaseClient } from '@/lib/supabase';

export type PrayerCalculationMethod = 'indonesia' | 'mwl' | 'egyptian' | 'umm_al_qura';
export type PrayerMadhab = 'shafi' | 'hanafi';

export type PrayerTimeKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type PrayerAdjustments = Record<PrayerTimeKey, number>;

export type PrayerSettings = {
  latitude: number;
  longitude: number;
  calculationMethod: PrayerCalculationMethod;
  madhab: PrayerMadhab;
  adjustments: PrayerAdjustments;
  timeZone: string | null;
};

export const PRAYER_TIMEZONE_OPTIONS: { value: string | null; label: string }[] = [
  { value: null, label: 'Ikuti perangkat' },
  { value: 'Asia/Jakarta', label: 'WIB (Jakarta)' },
  { value: 'Asia/Makassar', label: 'WITA (Makassar)' },
  { value: 'Asia/Jayapura', label: 'WIT (Jayapura)' },
];

const TIME_ZONE_PATTERN = /^[A-Za-z]+\/[A-Za-z_]+$/;

export function resolvePrayerTimeZone(settings: PrayerSettings) {
  return settings.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export type PrayerSettingsDraft = PrayerSettings;

export const PRAYER_METHOD_OPTIONS: {
  value: PrayerCalculationMethod;
  label: string;
}[] = [
  { value: 'indonesia', label: 'Kemenag Indonesia' },
  { value: 'mwl', label: 'Muslim World League' },
  { value: 'egyptian', label: 'Egyptian' },
  { value: 'umm_al_qura', label: 'Umm al-Qura' },
];

export const PRAYER_MADHAB_OPTIONS: { value: PrayerMadhab; label: string }[] = [
  { value: 'shafi', label: "Syafi'i" },
  { value: 'hanafi', label: 'Hanafi' },
];

const prayerLabels = {
  fajr: 'Subuh',
  dhuhr: 'Zuhur',
  asr: 'Asar',
  maghrib: 'Magrib',
  isha: 'Isya',
} as const;

const methodParameters = {
  indonesia: () => CalculationMethod.Singapore(),
  mwl: () => CalculationMethod.MuslimWorldLeague(),
  egyptian: () => CalculationMethod.Egyptian(),
  umm_al_qura: () => CalculationMethod.UmmAlQura(),
} satisfies Record<PrayerCalculationMethod, () => ReturnType<typeof CalculationMethod.Singapore>>;

const prayerTimeFormatters = new Map<string, Intl.DateTimeFormat>();

function getPrayerTimeFormatter(timeZone?: string) {
  const key = timeZone ?? '';
  const cached = prayerTimeFormatters.get(key);
  if (cached) {
    return cached;
  }
  const formatter = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    ...(timeZone ? { timeZone } : {}),
  });
  prayerTimeFormatters.set(key, formatter);
  return formatter;
}

export type PrayerTimeEntry = {
  key: keyof typeof prayerLabels;
  label: string;
  time: Date;
};

export type PrayerSchedule = {
  times: PrayerTimeEntry[];
  nextPrayer: PrayerTimeEntry;
  timeZone: string;
};

function isPrayerCalculationMethod(value: unknown): value is PrayerCalculationMethod {
  return value === 'indonesia' || value === 'mwl' || value === 'egyptian' || value === 'umm_al_qura';
}

function isPrayerMadhab(value: unknown): value is PrayerMadhab {
  return value === 'shafi' || value === 'hanafi';
}

function readCoordinate(value: unknown, label: string) {
  if (
    (typeof value !== 'number' && typeof value !== 'string') ||
    (typeof value === 'string' && value.trim().length === 0)
  ) {
    throw new Error(`Koordinat ${label} dari Supabase tidak valid.`);
  }

  const coordinate = Number(value);
  if (!Number.isFinite(coordinate)) {
    throw new Error(`Koordinat ${label} dari Supabase tidak valid.`);
  }
  return coordinate;
}

const ADJUST_LIMIT = 60;

export const PRAYER_ADJUSTMENT_KEYS: PrayerTimeKey[] = [
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
];

const adjustmentColumns: Record<PrayerTimeKey, string> = {
  fajr: 'fajr_adjust',
  dhuhr: 'dhuhr_adjust',
  asr: 'asr_adjust',
  maghrib: 'maghrib_adjust',
  isha: 'isha_adjust',
};

function readAdjustment(row: Record<string, unknown>, key: PrayerTimeKey) {
  const value = row[adjustmentColumns[key]];
  if (typeof value !== 'number' || !Number.isInteger(value) || Math.abs(value) > ADJUST_LIMIT) {
    throw new Error('Penyesuaian menit jadwal salat dari Supabase tidak valid.');
  }
  return value;
}

function asSettings(value: unknown): PrayerSettings {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Pengaturan jadwal salat dari Supabase tidak valid.');
  }

  const row = value as Record<string, unknown>;
  const latitude = readCoordinate(row.latitude, 'lintang');
  const longitude = readCoordinate(row.longitude, 'bujur');

  if (
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90 ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180 ||
    !isPrayerCalculationMethod(row.calculation_method) ||
    !isPrayerMadhab(row.madhab)
  ) {
    throw new Error('Koordinat atau metode perhitungan jadwal salat tidak valid.');
  }

  return {
    latitude,
    longitude,
    calculationMethod: row.calculation_method,
    madhab: row.madhab,
    adjustments: {
      fajr: readAdjustment(row, 'fajr'),
      dhuhr: readAdjustment(row, 'dhuhr'),
      asr: readAdjustment(row, 'asr'),
      maghrib: readAdjustment(row, 'maghrib'),
      isha: readAdjustment(row, 'isha'),
    },
    timeZone:
      row.time_zone === null || row.time_zone === undefined
        ? null
        : typeof row.time_zone === 'string' && TIME_ZONE_PATTERN.test(row.time_zone)
          ? row.time_zone
          : (() => {
              throw new Error('Zona waktu jadwal salat dari Supabase tidak valid.');
            })(),
  };
}

function roundCoordinate(value: number) {
  const rounded = Math.round(value * 1000) / 1000;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function validateDraft(draft: PrayerSettingsDraft) {
  if (
    !Number.isFinite(draft.latitude) ||
    draft.latitude < -90 ||
    draft.latitude > 90 ||
    !Number.isFinite(draft.longitude) ||
    draft.longitude < -180 ||
    draft.longitude > 180
  ) {
    throw new Error('Masukkan koordinat lintang dan bujur yang valid.');
  }
  if (!isPrayerCalculationMethod(draft.calculationMethod)) {
    throw new Error('Metode perhitungan salat tidak valid.');
  }
  if (!isPrayerMadhab(draft.madhab)) {
    throw new Error('Mazhab untuk perhitungan waktu Asar tidak valid.');
  }
  for (const key of PRAYER_ADJUSTMENT_KEYS) {
    const value = draft.adjustments[key];
    if (!Number.isInteger(value) || Math.abs(value) > ADJUST_LIMIT) {
      throw new Error('Penyesuaian menit harus bilangan bulat antara -60 dan 60.');
    }
  }
  if (draft.timeZone !== null && !TIME_ZONE_PATTERN.test(draft.timeZone)) {
    throw new Error('Zona waktu tidak valid.');
  }
}

export async function loadPrayerSettings(): Promise<PrayerSettings | null> {
  const { data, error } = await getSupabaseClient()
    .from('app_prayer_settings')
    .select(
      'latitude, longitude, calculation_method, madhab, fajr_adjust, dhuhr_adjust, asr_adjust, maghrib_adjust, isha_adjust, time_zone'
    )
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? asSettings(data) : null;
}

export async function savePrayerSettings(draft: PrayerSettingsDraft): Promise<PrayerSettings> {
  validateDraft(draft);
  const settings = {
    latitude: roundCoordinate(draft.latitude),
    longitude: roundCoordinate(draft.longitude),
    calculation_method: draft.calculationMethod,
    madhab: draft.madhab,
  };

  const { data, error } = await getSupabaseClient()
    .from('app_prayer_settings')
    .upsert(settings, { onConflict: 'user_id' })
    .select(
      'latitude, longitude, calculation_method, madhab, fajr_adjust, dhuhr_adjust, asr_adjust, maghrib_adjust, isha_adjust, time_zone'
    )
    .single();

  if (error) {
    throw error;
  }

  return asSettings(data);
}

function createPrayerTimes(settings: PrayerSettings, date: Date) {
  const parameters = methodParameters[settings.calculationMethod]();
  parameters.madhab = settings.madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return new PrayerTimes(new Coordinates(settings.latitude, settings.longitude), date, parameters);
}

function applyAdjustment(time: Date, minutes: number) {
  return minutes === 0 ? time : new Date(time.getTime() + minutes * 60_000);
}

function getDailyTimes(settings: PrayerSettings, date: Date): PrayerTimeEntry[] {
  const dailyTimes = createPrayerTimes(settings, date);
  const times: PrayerTimeEntry[] = [
    { key: 'fajr', label: prayerLabels.fajr, time: applyAdjustment(dailyTimes.fajr, settings.adjustments.fajr) },
    { key: 'dhuhr', label: prayerLabels.dhuhr, time: applyAdjustment(dailyTimes.dhuhr, settings.adjustments.dhuhr) },
    { key: 'asr', label: prayerLabels.asr, time: applyAdjustment(dailyTimes.asr, settings.adjustments.asr) },
    { key: 'maghrib', label: prayerLabels.maghrib, time: applyAdjustment(dailyTimes.maghrib, settings.adjustments.maghrib) },
    { key: 'isha', label: prayerLabels.isha, time: applyAdjustment(dailyTimes.isha, settings.adjustments.isha) },
  ];

  if (times.some((prayer) => !Number.isFinite(prayer.time.getTime()))) {
    throw new Error('Jadwal tidak dapat dihitung untuk koordinat dan tanggal tersebut.');
  }

  return times;
}

function getLocalDateParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = Number(parts.find((part) => part.type === 'year')?.value ?? NaN);
  const month = Number(parts.find((part) => part.type === 'month')?.value ?? NaN);
  const day = Number(parts.find((part) => part.type === 'day')?.value ?? NaN);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    throw new Error('Tanggal hari ini tidak dapat ditentukan untuk zona waktu tersebut.');
  }
  return { year, month, day };
}

export function calculatePrayerSchedule(
  settings: PrayerSettings,
  now: Date = new Date()
): PrayerSchedule {
  const timeZone = resolvePrayerTimeZone(settings);
  const { year, month, day } = getLocalDateParts(now, timeZone);
  const today = new Date(year, month - 1, day);
  const times = getDailyTimes(settings, today);
  const upcoming = times.find((prayer) => prayer.time.getTime() > now.getTime());

  let nextPrayer = upcoming;
  if (!nextPrayer) {
    const tomorrow = new Date(year, month - 1, day + 1);
    nextPrayer = getDailyTimes(settings, tomorrow)[0];
  }

  return {
    times,
    nextPrayer,
    timeZone,
  };
}

export function formatPrayerTime(value: Date, timeZone?: string) {
  return getPrayerTimeFormatter(timeZone).format(value);
}

export function formatPrayerCountdown(target: Date, now: Date) {
  const remainingMinutes = Math.max(0, Math.ceil((target.getTime() - now.getTime()) / 60_000));
  const hours = Math.floor(remainingMinutes / 60);
  const minutes = remainingMinutes % 60;

  if (hours === 0) {
    return `dalam ${minutes} menit`;
  }
  if (minutes === 0) {
    return `dalam ${hours} jam`;
  }
  return `dalam ${hours} jam ${minutes} menit`;
}

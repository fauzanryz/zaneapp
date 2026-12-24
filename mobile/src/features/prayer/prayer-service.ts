import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';

import { getSupabaseClient } from '@/lib/supabase';

export type PrayerCalculationMethod = 'indonesia' | 'mwl' | 'egyptian' | 'umm_al_qura';
export type PrayerMadhab = 'shafi' | 'hanafi';

export type PrayerSettings = {
  latitude: number;
  longitude: number;
  calculationMethod: PrayerCalculationMethod;
  madhab: PrayerMadhab;
};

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

const prayerTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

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
}

export async function loadPrayerSettings(): Promise<PrayerSettings | null> {
  const { data, error } = await getSupabaseClient()
    .from('app_prayer_settings')
    .select('latitude, longitude, calculation_method, madhab')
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
    .select('latitude, longitude, calculation_method, madhab')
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

function getDailyTimes(settings: PrayerSettings, date: Date): PrayerTimeEntry[] {
  const dailyTimes = createPrayerTimes(settings, date);
  const times: PrayerTimeEntry[] = [
    { key: 'fajr', label: prayerLabels.fajr, time: dailyTimes.fajr },
    { key: 'dhuhr', label: prayerLabels.dhuhr, time: dailyTimes.dhuhr },
    { key: 'asr', label: prayerLabels.asr, time: dailyTimes.asr },
    { key: 'maghrib', label: prayerLabels.maghrib, time: dailyTimes.maghrib },
    { key: 'isha', label: prayerLabels.isha, time: dailyTimes.isha },
  ];

  if (times.some((prayer) => !Number.isFinite(prayer.time.getTime()))) {
    throw new Error('Jadwal tidak dapat dihitung untuk koordinat dan tanggal tersebut.');
  }

  return times;
}

export function calculatePrayerSchedule(
  settings: PrayerSettings,
  now: Date = new Date()
): PrayerSchedule {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const times = getDailyTimes(settings, today);
  const upcoming = times.find((prayer) => prayer.time.getTime() > now.getTime());

  let nextPrayer = upcoming;
  if (!nextPrayer) {
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    nextPrayer = getDailyTimes(settings, tomorrow)[0];
  }

  return {
    times,
    nextPrayer,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}

export function formatPrayerTime(value: Date) {
  return prayerTimeFormatter.format(value);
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

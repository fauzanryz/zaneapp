const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  'Rabiul Awal',
  'Rabiul Akhir',
  'Jumadil Awal',
  'Jumadil Akhir',
  'Rajab',
  'Syaban',
  'Ramadan',
  'Syawal',
  'Zulkaidah',
  'Zulhijah',
];

export type HijriDate = {
  day: number;
  month: number;
  year: number;
};

export function toHijriDate(date: Date): HijriDate {
  let year = date.getFullYear();
  let month = date.getMonth() + 1;
  const day = date.getDate();
  if (month < 3) {
    year -= 1;
    month += 12;
  }
  const a = Math.floor(year / 100);
  const b = 2 - a + Math.floor(a / 4);
  const julianDay =
    Math.floor(365.25 * (year + 4716)) +
    Math.floor(30.6001 * (month + 1)) +
    day +
    b -
    1524;
  const z = julianDay - 1948440 + 10632;
  const n = Math.floor((z - 1) / 10631);
  const remainder = z - 10631 * n + 354;
  const j =
    Math.floor((10985 - remainder) / 5316) * Math.floor((50 * remainder) / 17719) +
    Math.floor(remainder / 5670) * Math.floor((43 * remainder) / 15238);
  const z2 =
    remainder -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const hijriMonth = Math.floor((24 * z2) / 709);
  const hijriDay = z2 - Math.floor((709 * hijriMonth) / 24);
  const hijriYear = 30 * n + j - 30;
  return { day: hijriDay, month: hijriMonth, year: hijriYear };
}

export function formatHijriDate(date: Date) {
  const hijri = toHijriDate(date);
  const monthName = HIJRI_MONTHS[hijri.month - 1] ?? '';
  return `${hijri.day} ${monthName} ${hijri.year} H`;
}

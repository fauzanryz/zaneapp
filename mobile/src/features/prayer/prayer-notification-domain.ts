import type { PrayerSchedule } from '@/features/prayer/prayer-service';

export type PrayerNotificationSlot = {
  key: string;
  label: string;
  hour: number;
  minute: number;
};

export function buildPrayerNotificationSlots(
  schedule: PrayerSchedule
): PrayerNotificationSlot[] {
  return schedule.times.map((prayer) => ({
    key: prayer.key,
    label: prayer.label,
    hour: prayer.time.getHours(),
    minute: prayer.time.getMinutes(),
  }));
}

export function slotNotificationKey(slot: PrayerNotificationSlot) {
  return `prayer:${slot.key}:${String(slot.hour).padStart(2, '0')}:${String(slot.minute).padStart(2, '0')}`;
}

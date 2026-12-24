import type { PrayerSchedule } from '@/features/prayer/prayer-service';

const UNSUPPORTED = 'Pengingat salat hanya tersedia di aplikasi Android atau iOS.';

export async function isPrayerNotificationEnabled() {
  return false;
}

export async function enablePrayerNotifications(_schedule: PrayerSchedule): Promise<void> {
  throw new Error(UNSUPPORTED);
}

export async function disablePrayerNotifications(): Promise<void> {}

export async function reschedulePrayerNotifications(_schedule: PrayerSchedule): Promise<void> {}

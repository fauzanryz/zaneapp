import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { AndroidImportance } from 'expo-notifications';

import {
  buildPrayerNotificationSlots,
  type PrayerNotificationSlot,
} from '@/features/prayer/prayer-notification-domain';
import type { PrayerSchedule } from '@/features/prayer/prayer-service';

const ENABLED_KEY = 'zaneapp.prayerNotifications';
const CHANNEL_ID = 'prayer-times';

async function requestPermission() {
  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted') {
    return true;
  }
  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === 'granted';
}

async function cancelScheduled() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const prayerIds = scheduled
    .filter((item) => item.content.data?.kind === 'prayer')
    .map((item) => item.identifier);
  await Promise.all(
    prayerIds.map((identifier) => Notifications.cancelScheduledNotificationAsync(identifier))
  );
}

async function scheduleSlots(slots: PrayerNotificationSlot[]) {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Waktu salat',
      description: 'Pengingat waktu salat harian di perangkat.',
      importance: AndroidImportance.DEFAULT,
    });
  }
  await cancelScheduled();
  await Promise.all(
    slots.map((slot) =>
      Notifications.scheduleNotificationAsync({
        content: {
          title: `Waktu ${slot.label}`,
          body: 'Sudah masuk waktu salat.',
          data: { kind: 'prayer', prayer: slot.key },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: slot.hour,
          minute: slot.minute,
          channelId: CHANNEL_ID,
        },
      })
    )
  );
}

export async function isPrayerNotificationEnabled() {
  const stored = await SecureStore.getItemAsync(ENABLED_KEY);
  return stored === '1';
}

export async function enablePrayerNotifications(schedule: PrayerSchedule) {
  const granted = await requestPermission();
  if (!granted) {
    throw new Error('Izin notifikasi belum diberikan. Aktifkan notifikasi ZaneApp di pengaturan perangkat.');
  }
  await scheduleSlots(buildPrayerNotificationSlots(schedule));
  await SecureStore.setItemAsync(ENABLED_KEY, '1');
}

export async function disablePrayerNotifications() {
  await cancelScheduled();
  await SecureStore.deleteItemAsync(ENABLED_KEY);
}

export async function reschedulePrayerNotifications(schedule: PrayerSchedule) {
  if (!(await isPrayerNotificationEnabled())) {
    return;
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.status !== 'granted') {
    return;
  }
  await scheduleSlots(buildPrayerNotificationSlots(schedule));
}

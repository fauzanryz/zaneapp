import Constants from 'expo-constants';
import { AndroidImportance } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { getSupabaseClient } from '@/lib/supabase';

const TOKEN_STORAGE_KEY = 'zaneapp.taskReminderPushToken';
const EXPO_PUSH_TOKEN_PATTERN = /^(?:ExpoPushToken|ExponentPushToken)\[[A-Za-z0-9_-]+\]$/;

export function configureTaskReminderNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function registerTaskReminderDevice(): Promise<void> {
  const platform = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : null;
  if (!platform) {
    throw new Error('Pengingat push hanya tersedia di aplikasi Android atau iOS.');
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('task-reminders', {
      name: 'Pengingat tugas',
      description: 'Pengingat umum untuk tugas yang belum selesai.',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  const permissions = await Notifications.getPermissionsAsync();
  const finalStatus =
    permissions.status === 'granted'
      ? 'granted'
      : (await Notifications.requestPermissionsAsync()).status;
  if (finalStatus !== 'granted') {
    throw new Error('Izin notifikasi belum diberikan. Aktifkan notifikasi ZaneApp di pengaturan perangkat.');
  }

  const projectId =
    Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) {
    throw new Error('Project ID Expo belum diatur. Hubungkan aplikasi ke proyek EAS sebelum memakai pengingat.');
  }

  let pushToken: string;
  try {
    pushToken = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Kesalahan tidak diketahui.';
    throw new Error(`Token push gagal dibuat: ${message}`);
  }
  if (!EXPO_PUSH_TOKEN_PATTERN.test(pushToken)) {
    throw new Error('Expo mengembalikan token push dengan format yang tidak valid.');
  }

  await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, pushToken);
  const { error } = await getSupabaseClient().rpc('register_app_push_token', {
    p_expo_push_token: pushToken,
    p_platform: platform,
  });
  if (error) {
    throw new Error(`Pendaftaran perangkat untuk pengingat gagal: ${error.message}`);
  }
}

export async function unregisterTaskReminderDevice(): Promise<void> {
  const pushToken = await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
  if (!pushToken) {
    return;
  }

  const { error } = await getSupabaseClient().rpc('unregister_app_push_token', {
    p_expo_push_token: pushToken,
  });
  if (error) {
    throw new Error(`Perangkat gagal dilepas dari pengingat: ${error.message}`);
  }
  await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
}

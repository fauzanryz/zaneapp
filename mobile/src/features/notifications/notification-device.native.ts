import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';

export type NotificationPermissionStatus = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export async function getNotificationPermissionStatus(): Promise<NotificationPermissionStatus> {
  const permission = await Notifications.getPermissionsAsync();
  if (permission.status === 'granted') {
    return 'granted';
  }
  if (permission.canAskAgain) {
    return 'undetermined';
  }
  return 'denied';
}

export async function openNotificationSettings(): Promise<void> {
  if (Platform.OS === 'ios') {
    await Linking.openURL('app-settings:');
    return;
  }
  await Linking.openSettings();
}

export async function requestNotificationPermission(): Promise<NotificationPermissionStatus> {
  await Notifications.requestPermissionsAsync();
  return getNotificationPermissionStatus();
}

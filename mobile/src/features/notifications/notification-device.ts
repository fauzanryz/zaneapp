export type NotificationPermissionStatus = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export async function getNotificationPermissionStatus(): Promise<NotificationPermissionStatus> {
  return 'unsupported';
}

export async function openNotificationSettings(): Promise<void> {}

import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { getLocalDateKey } from '@/features/finance/format';
import { isEventRemindersEnabled } from '@/features/notifications/notification-preferences';
import { nextReminderAt } from '@/features/planner/event-domain';
import type { PlannerEvent } from '@/features/planner/types';

const CHANNEL_ID = 'event-reminders';

async function cancelEventReminders() {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const ids = scheduled
    .filter((item) => item.content.data?.kind === 'event')
    .map((item) => item.identifier);
  await Promise.all(
    ids.map((identifier) => Notifications.cancelScheduledNotificationAsync(identifier))
  );
}

export async function syncEventReminders(
  events: PlannerEvent[],
  promptPermission: boolean
): Promise<number> {
  await cancelEventReminders();
  if (!(await isEventRemindersEnabled())) {
    return 0;
  }
  const now = new Date();
  const today = getLocalDateKey(now);
  const due = events.flatMap((event) => {
    const at = nextReminderAt(event, today, now);
    return at === null ? [] : [{ event, at }];
  });
  if (due.length === 0) {
    return 0;
  }

  let status = (await Notifications.getPermissionsAsync()).status;
  if (status !== 'granted' && promptPermission) {
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  if (status !== 'granted') {
    return -1;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Pengingat agenda',
      description: 'Pengingat acara dari Planner.',
      importance: AndroidImportance.HIGH,
    });
  }

  for (const { event, at } of due) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Pengingat agenda',
        body: event.title,
        data: { kind: 'event', eventId: event.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: at,
        channelId: CHANNEL_ID,
      },
    });
  }
  return due.length;
}

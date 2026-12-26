import * as SecureStore from 'expo-secure-store';

const EVENT_REMINDERS_KEY = 'zaneapp.eventRemindersEnabled';

export async function isEventRemindersEnabled(): Promise<boolean> {
  const stored = await SecureStore.getItemAsync(EVENT_REMINDERS_KEY);
  return stored !== '0';
}

export async function setEventRemindersEnabled(enabled: boolean): Promise<void> {
  await SecureStore.setItemAsync(EVENT_REMINDERS_KEY, enabled ? '1' : '0');
}

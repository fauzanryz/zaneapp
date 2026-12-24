export const configureTaskReminderNotifications = () => undefined;

export async function registerTaskReminderDevice(): Promise<void> {
  throw new Error('Pengingat push hanya tersedia di aplikasi Android atau iOS.');
}

export async function unregisterTaskReminderDevice(): Promise<void> {}

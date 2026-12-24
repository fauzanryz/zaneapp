export function buildTaskReminderMessage(to: string) {
  return {
    to,
    sound: 'default',
    title: 'Pengingat tugas',
    body: 'Ada tugas yang perlu kamu kerjakan.',
    channelId: 'task-reminders',
  };
}

import assert from 'node:assert/strict';
import test from 'node:test';

import { buildTaskReminderMessage } from './task-reminder.ts';

test('builds a generic push payload without task content', () => {
  assert.deepEqual(buildTaskReminderMessage('ExponentPushToken[test-token]'), {
    to: 'ExponentPushToken[test-token]',
    sound: 'default',
    title: 'Pengingat tugas',
    body: 'Ada tugas yang perlu kamu kerjakan.',
    channelId: 'task-reminders',
  });
});

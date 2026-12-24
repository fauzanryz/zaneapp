import assert from 'node:assert/strict';
import test from 'node:test';

import {
  formatPlannerDate,
  createPlannerReminder,
  getPlannerReminderFields,
  getPlannerHomePreview,
  isValidPlannerDate,
  validatePlannerTaskDraft,
} from './planner-domain.ts';

const validDraft = {
  title: '  Beli kebutuhan  ',
  description: '  Minggu ini  ',
  status: 'todo',
  priority: 'medium',
  dueDate: '2026-02-28',
  reminderAt: null,
  reminderTime: null,
  reminderTimezone: null,
};

test('normalizes task text and preserves its date-only value', () => {
  assert.deepEqual(validatePlannerTaskDraft(validDraft), {
    ...validDraft,
    title: 'Beli kebutuhan',
    description: 'Minggu ini',
  });
});

test('rejects invalid calendar dates, blank titles, and oversized text', () => {
  assert.equal(isValidPlannerDate('2026-02-29'), false);
  assert.equal(isValidPlannerDate('2024-02-29'), true);
  assert.throws(
    () => validatePlannerTaskDraft({ ...validDraft, title: '   ' }),
    /Judul tugas harus berisi/
  );
  assert.throws(
    () => validatePlannerTaskDraft({ ...validDraft, description: 'x'.repeat(1001) }),
    /Deskripsi maksimal/
  );
});

test('formats a date-only value in local calendar terms', () => {
  assert.equal(formatPlannerDate('2026-02-28'), '28 Februari 2026');
});

test('creates and formats a reminder using the selected timezone', () => {
  const reminder = createPlannerReminder(
    '2026-12-19',
    '10:00',
    'Asia/Jakarta',
    new Date('2026-12-19T00:00:00.000Z')
  );

  assert.equal(reminder.reminderAt, '2026-12-19T03:00:00.000Z');
  assert.equal(reminder.reminderTime, '10:00');
  assert.deepEqual(getPlannerReminderFields(reminder.reminderAt, reminder.reminderTimezone), {
    date: '2026-12-19',
    time: '10:00',
  });
});

test('rejects invalid, past, and unavailable reminder times', () => {
  const now = new Date('2026-12-19T03:00:00.000Z');
  assert.throws(
    () => createPlannerReminder('2026-12-19', '25:00', 'Asia/Jakarta', now),
    /Jam pengingat harus valid/
  );
  assert.throws(
    () => createPlannerReminder('2026-12-19', '09:59', 'Asia/Jakarta', now),
    /masa depan/
  );
  assert.throws(
    () => createPlannerReminder(
      '2026-03-08',
      '02:30',
      'America/New_York',
      new Date('2026-03-01T00:00:00.000Z')
    ),
    /tidak tersedia/
  );
});

test('prioritizes overdue and due-today tasks, excludes done and undated tasks, and caps previews', () => {
  const tasks = [
    { id: 'later', dueDate: '2026-12-24', status: 'todo' },
    { id: 'done-today', dueDate: '2026-12-21', status: 'done' },
    { id: 'today', dueDate: '2026-12-21', status: 'in_progress' },
    { id: 'overdue', dueDate: '2026-12-20', status: 'todo' },
    { id: 'undated', dueDate: null, status: 'todo' },
    { id: 'older', dueDate: '2026-12-19', status: 'todo' },
    { id: 'yesterday', dueDate: '2026-12-18', status: 'todo' },
  ];

  const preview = getPlannerHomePreview(tasks, '2026-12-21');
  assert.deepEqual(preview.tasks.map((task) => task.id), ['yesterday', 'older', 'overdue']);
  assert.equal(preview.totalCount, 4);
  assert.equal(preview.isUpcoming, false);
});

test('shows only the nearest upcoming tasks when nothing is due yet', () => {
  const preview = getPlannerHomePreview(
    [
      { id: 'far', dueDate: '2026-12-29', status: 'todo' },
      { id: 'near', dueDate: '2026-12-22', status: 'todo' },
      { id: 'done', dueDate: '2026-12-22', status: 'done' },
    ],
    '2026-12-21'
  );

  assert.deepEqual(preview.tasks.map((task) => task.id), ['near', 'far']);
  assert.equal(preview.totalCount, 2);
  assert.equal(preview.isUpcoming, true);
});

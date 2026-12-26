import test from 'node:test';
import assert from 'node:assert/strict';

import {
  formatEventTimeRange,
  nextOccurrenceOnOrAfter,
  nextReminderAt,
  sortEvents,
  splitEvents,
  stepRecurrence,
} from './event-domain.ts';

function makeEvent(overrides = {}) {
  return {
    id: 'e',
    title: 'Rapat',
    note: null,
    eventDate: '2026-12-24',
    startTime: '09:00',
    endTime: '10:30',
    recurrence: 'none',
    recurrenceUntil: null,
    reminderMinutesBefore: null,
    ...overrides,
  };
}

const events = [
  makeEvent({ id: 'c', title: 'Rapat', eventDate: '2026-12-24', startTime: '09:00' }),
  makeEvent({ id: 'a', title: 'Servis', eventDate: '2026-12-24', startTime: null, endTime: null }),
  makeEvent({ id: 'b', title: 'Lama', eventDate: '2026-12-20', startTime: '15:00', endTime: null }),
  makeEvent({ id: 'd', title: 'Kontrol', eventDate: '2026-12-26', startTime: '08:00', endTime: null }),
];

test('sorts by date, all-day first, then start time', () => {
  const sorted = sortEvents(events);
  assert.deepEqual(sorted.map((event) => event.id), ['b', 'a', 'c', 'd']);
});

test('splits events around today and lists past newest first', () => {
  const { upcoming, past } = splitEvents(events, '2026-12-24');
  assert.deepEqual(upcoming.map((event) => event.id), ['a', 'c', 'd']);
  assert.deepEqual(past.map((event) => event.id), ['b']);
});

test('formats time ranges', () => {
  assert.equal(formatEventTimeRange(events[0]), '09:00\u201310:30');
  assert.equal(formatEventTimeRange(events[1]), 'Sepanjang hari');
  assert.equal(formatEventTimeRange(events[2]), '15:00');
});

test('steps weekly, monthly with clamping, and yearly with leap day clamping', () => {
  assert.equal(stepRecurrence('2026-12-24', 'weekly'), '2026-12-31');
  assert.equal(stepRecurrence('2026-01-31', 'monthly'), '2026-02-28');
  assert.equal(stepRecurrence('2026-12-31', 'monthly'), '2027-01-31');
  assert.equal(stepRecurrence('2024-02-29', 'yearly'), '2025-02-28');
});

test('finds the next occurrence of recurring events within the until date', () => {
  const weekly = makeEvent({ recurrence: 'weekly', eventDate: '2026-12-10', recurrenceUntil: '2026-12-31' });
  assert.equal(nextOccurrenceOnOrAfter(weekly, '2026-12-24'), '2026-12-24');
  assert.equal(nextOccurrenceOnOrAfter(weekly, '2026-12-25'), '2026-12-31');
  assert.equal(nextOccurrenceOnOrAfter(weekly, '2027-01-01'), null);
  const once = makeEvent({ eventDate: '2026-12-20' });
  assert.equal(nextOccurrenceOnOrAfter(once, '2026-12-24'), null);
});

test('computes the next reminder time, skipping occurrences whose reminder already passed', () => {
  const reminder = makeEvent({
    recurrence: 'weekly',
    eventDate: '2026-12-24',
    startTime: '09:00',
    reminderMinutesBefore: 30,
  });
  const early = new Date(2026, 11, 24, 7, 0);
  assert.equal(nextReminderAt(reminder, '2026-12-24', early).getTime(), new Date(2026, 11, 24, 8, 30).getTime());
  const late = new Date(2026, 11, 24, 9, 0);
  assert.equal(nextReminderAt(reminder, '2026-12-24', late).getTime(), new Date(2026, 11, 31, 8, 30).getTime());
  const allDay = makeEvent({ startTime: null, reminderMinutesBefore: 0 });
  assert.equal(nextReminderAt(allDay, '2026-12-24', early).getTime(), new Date(2026, 11, 24, 8, 0).getTime());
  assert.equal(nextReminderAt(makeEvent({ reminderMinutesBefore: null }), '2026-12-24', early), null);
});

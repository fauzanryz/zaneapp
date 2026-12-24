import test from 'node:test';
import assert from 'node:assert/strict';

import { formatEventTimeRange, sortEvents, splitEvents } from './event-domain.ts';

const events = [
  { id: 'c', title: 'Rapat', note: null, eventDate: '2026-12-24', startTime: '09:00', endTime: '10:30' },
  { id: 'a', title: 'Servis', note: null, eventDate: '2026-12-24', startTime: null, endTime: null },
  { id: 'b', title: 'Lama', note: null, eventDate: '2026-12-20', startTime: '15:00', endTime: null },
  { id: 'd', title: 'Kontrol', note: null, eventDate: '2026-12-26', startTime: '08:00', endTime: null },
];

test('sorts by date, all-day first, then start time', () => {
  const sorted = sortEvents(events);
  assert.deepEqual(
    sorted.map((event) => event.id),
    ['b', 'a', 'c', 'd']
  );
});

test('splits events around today and lists past newest first', () => {
  const { upcoming, past } = splitEvents(events, '2026-12-24');
  assert.deepEqual(
    upcoming.map((event) => event.id),
    ['a', 'c', 'd']
  );
  assert.deepEqual(
    past.map((event) => event.id),
    ['b']
  );
});

test('formats time ranges', () => {
  assert.equal(formatEventTimeRange(events[0]), '09:00\u201310:30');
  assert.equal(formatEventTimeRange(events[1]), 'Sepanjang hari');
  assert.equal(formatEventTimeRange(events[2]), '15:00');
});

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildPrayerNotificationSlots,
  slotNotificationKey,
} from './prayer-notification-domain.ts';

const schedule = {
  timeZone: 'Asia/Makassar',
  nextPrayer: { key: 'fajr', label: 'Subuh', time: new Date(2026, 11, 24, 4, 45) },
  times: [
    { key: 'fajr', label: 'Subuh', time: new Date(2026, 11, 24, 4, 45) },
    { key: 'dhuhr', label: 'Zuhur', time: new Date(2026, 11, 24, 12, 7) },
    { key: 'asr', label: 'Asar', time: new Date(2026, 11, 24, 15, 22) },
    { key: 'maghrib', label: 'Magrib', time: new Date(2026, 11, 24, 18, 30) },
    { key: 'isha', label: 'Isya', time: new Date(2026, 11, 24, 19, 42) },
  ],
};

test('builds one slot per prayer with local hour and minute', () => {
  const slots = buildPrayerNotificationSlots(schedule);
  assert.equal(slots.length, 5);
  assert.deepEqual(slots[0], { key: 'fajr', label: 'Subuh', hour: 4, minute: 45 });
  assert.deepEqual(slots[4], { key: 'isha', label: 'Isya', hour: 19, minute: 42 });
});

test('notification keys stay stable and contain no account data', () => {
  const slots = buildPrayerNotificationSlots(schedule);
  assert.equal(slotNotificationKey(slots[1]), 'prayer:dhuhr:12:07');
  assert.equal(slotNotificationKey(slots[0]), slotNotificationKey(slots[0]));
});

import test from 'node:test';
import assert from 'node:assert/strict';

import { formatHijriDate, toHijriDate } from './hijri.ts';

test('converts a known Ramadan start and formats Indonesian month names', () => {
  assert.deepEqual(toHijriDate(new Date(2025, 2, 1, 12)), { day: 1, month: 9, year: 1446 });
  assert.equal(formatHijriDate(new Date(2025, 2, 1, 12)), '1 Ramadan 1446 H');
});

test('advances one hijri day per gregorian day and stays monotonic across a month', () => {
  const first = toHijriDate(new Date(2026, 11, 1, 12));
  const second = toHijriDate(new Date(2026, 11, 2, 12));
  const month = first.month === 12 ? 1 : first.month + 1;
  const expected = first.day >= 29 ? 1 : first.day + 1;
  assert.equal(second.day, expected);
  assert.equal(second.month, first.day >= 29 ? month : first.month);
});

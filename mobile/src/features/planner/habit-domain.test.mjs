import test from 'node:test';
import assert from 'node:assert/strict';

import { calculateHabitStreak, isHabitDoneOn, shiftDateKey } from './habit-domain.ts';

const habit = {
  id: 'h1',
  name: 'Baca',
  logDates: ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-24'],
};

test('shifts date keys across month boundaries', () => {
  assert.equal(shiftDateKey('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDateKey('2026-03-01', -1), '2026-02-28');
});

test('counts a streak ending today', () => {
  const doneToday = { ...habit, logDates: [...habit.logDates, '2026-12-23'] };
  assert.equal(calculateHabitStreak(doneToday, '2026-12-24'), 5);
});

test('keeps the streak alive when yesterday was done but today is not yet', () => {
  assert.equal(calculateHabitStreak(habit, '2026-12-23'), 3);
  assert.equal(calculateHabitStreak(habit, '2026-12-26'), 0);
});

test('reports whether a day is already logged', () => {
  assert.equal(isHabitDoneOn(habit, '2026-12-24'), true);
  assert.equal(isHabitDoneOn(habit, '2026-12-23'), false);
});

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateHabitStreak,
  habitCountOn,
  habitPeriodCount,
  isHabitPeriodMet,
  periodStart,
  shiftDateKey,
} from './habit-domain.ts';

function makeHabit(overrides = {}) {
  return {
    id: 'h1',
    name: 'Baca',
    frequency: 'daily',
    targetPerPeriod: 1,
    logs: [
      { date: '2026-12-20', count: 1 },
      { date: '2026-12-21', count: 1 },
      { date: '2026-12-22', count: 1 },
      { date: '2026-12-24', count: 1 },
    ],
    ...overrides,
  };
}

test('shifts date keys across month boundaries', () => {
  assert.equal(shiftDateKey('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDateKey('2026-03-01', -1), '2026-02-28');
});

test('daily single-target habit counts a streak ending today or yesterday', () => {
  const habit = makeHabit();
  assert.equal(calculateHabitStreak(habit, '2026-12-23'), 3);
  const doneToday = makeHabit({
    logs: [...habit.logs, { date: '2026-12-23', count: 1 }],
  });
  assert.equal(calculateHabitStreak(doneToday, '2026-12-24'), 5);
  assert.equal(calculateHabitStreak(habit, '2026-12-26'), 0);
  assert.equal(habitCountOn(habit, '2026-12-24'), 1);
});

test('daily multi-target habit needs the full count per day', () => {
  const habit = makeHabit({
    targetPerPeriod: 3,
    logs: [
      { date: '2026-12-23', count: 3 },
      { date: '2026-12-24', count: 2 },
    ],
  });
  assert.equal(habitPeriodCount(habit, '2026-12-24'), 2);
  assert.equal(isHabitPeriodMet(habit, '2026-12-24'), false);
  assert.equal(calculateHabitStreak(habit, '2026-12-24'), 1);
});

test('weekly habit sums logs across one Monday-based week', () => {
  assert.equal(periodStart('2026-12-24', 'weekly'), '2026-12-21');
  assert.equal(periodStart('2026-12-27', 'weekly'), '2026-12-21');
  assert.equal(periodStart('2026-12-28', 'weekly'), '2026-12-28');

  const habit = makeHabit({
    frequency: 'weekly',
    targetPerPeriod: 3,
    logs: [
      { date: '2026-12-15', count: 3 },
      { date: '2026-12-21', count: 2 },
      { date: '2026-12-24', count: 1 },
      { date: '2026-12-27', count: 1 },
    ],
  });
  assert.equal(habitPeriodCount(habit, '2026-12-24'), 4);
  assert.equal(isHabitPeriodMet(habit, '2026-12-24'), true);
  assert.equal(calculateHabitStreak(habit, '2026-12-24'), 2);
  assert.equal(calculateHabitStreak(habit, '2026-12-15'), 1);
  assert.equal(calculateHabitStreak(habit, '2027-01-05'), 0);
});

import type { PlannerHabit, PlannerHabitFrequency } from '@/features/planner/types';

function parseDateKey(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function toDateKey(date: Date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateKey(dateKey: string, days: number) {
  const date = parseDateKey(dateKey);
  date.setUTCDate(date.getUTCDate() + days);
  return toDateKey(date);
}

function weekStart(dateKey: string) {
  const date = parseDateKey(dateKey);
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;
  return shiftDateKey(dateKey, -daysSinceMonday);
}

export function periodStart(dateKey: string, frequency: PlannerHabitFrequency) {
  return frequency === 'weekly' ? weekStart(dateKey) : dateKey;
}

export function habitPeriodCount(habit: PlannerHabit, dateKey: string) {
  const start = periodStart(dateKey, habit.frequency);
  return habit.logs
    .filter((log) => periodStart(log.date, habit.frequency) === start)
    .reduce((total, log) => total + log.count, 0);
}

export function habitCountOn(habit: PlannerHabit, dateKey: string) {
  return habit.logs.find((log) => log.date === dateKey)?.count ?? 0;
}

export function isHabitPeriodMet(habit: PlannerHabit, dateKey: string) {
  return habitPeriodCount(habit, dateKey) >= habit.targetPerPeriod;
}

function previousPeriodKey(dateKey: string, frequency: PlannerHabitFrequency) {
  return frequency === 'weekly' ? shiftDateKey(dateKey, -7) : shiftDateKey(dateKey, -1);
}

export function calculateHabitStreak(habit: PlannerHabit, today: string) {
  let cursor = today;
  if (!isHabitPeriodMet(habit, cursor)) {
    cursor = previousPeriodKey(cursor, habit.frequency);
  }
  if (!isHabitPeriodMet(habit, cursor)) {
    return 0;
  }
  let streak = 0;
  while (isHabitPeriodMet(habit, cursor)) {
    streak += 1;
    cursor = previousPeriodKey(cursor, habit.frequency);
    if (streak > 3650) {
      break;
    }
  }
  return streak;
}

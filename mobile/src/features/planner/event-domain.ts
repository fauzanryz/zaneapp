import type { PlannerEvent, PlannerEventRecurrence } from '@/features/planner/types';

function parseDateKey(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return { year, month, day };
}

function toDateKey(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function addDays(dateKey: string, days: number) {
  const { year, month, day } = parseDateKey(dateKey);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return toDateKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

export function stepRecurrence(dateKey: string, recurrence: PlannerEventRecurrence) {
  const { year, month, day } = parseDateKey(dateKey);
  if (recurrence === 'weekly') {
    return addDays(dateKey, 7);
  }
  if (recurrence === 'monthly') {
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    const clampedDay = Math.min(day, daysInMonth(nextYear, nextMonth));
    return toDateKey(nextYear, nextMonth, clampedDay);
  }
  if (recurrence === 'yearly') {
    const nextYear = year + 1;
    const clampedDay = Math.min(day, daysInMonth(nextYear, month));
    return toDateKey(nextYear, month, clampedDay);
  }
  return dateKey;
}

export function sortEvents(events: PlannerEvent[]) {
  return [...events].sort((left, right) => {
    if (left.eventDate !== right.eventDate) {
      return left.eventDate < right.eventDate ? -1 : 1;
    }
    const leftTime = left.startTime ?? '';
    const rightTime = right.startTime ?? '';
    if (leftTime === rightTime) {
      return left.title.localeCompare(right.title, 'id-ID');
    }
    if (leftTime === '') {
      return -1;
    }
    if (rightTime === '') {
      return 1;
    }
    return leftTime < rightTime ? -1 : 1;
  });
}

export function splitEvents(events: PlannerEvent[], today: string) {
  const sorted = sortEvents(events);
  return {
    upcoming: sorted.filter((event) => nextOccurrenceOnOrAfter(event, today) !== null),
    past: sorted
      .filter((event) => nextOccurrenceOnOrAfter(event, today) === null)
      .reverse(),
  };
}

export function formatEventTimeRange(event: PlannerEvent) {
  if (event.startTime === null) {
    return 'Sepanjang hari';
  }
  return event.endTime === null
    ? event.startTime
    : `${event.startTime}\u2013${event.endTime}`;
}

export function nextOccurrenceOnOrAfter(event: PlannerEvent, fromDate: string): string | null {
  if (event.recurrence === 'none') {
    return event.eventDate >= fromDate ? event.eventDate : null;
  }
  let cursor = event.eventDate;
  for (let step = 0; step < 1200 && cursor < fromDate; step += 1) {
    cursor = stepRecurrence(cursor, event.recurrence);
  }
  if (cursor < fromDate) {
    return null;
  }
  if (event.recurrenceUntil !== null && cursor > event.recurrenceUntil) {
    return null;
  }
  return cursor;
}

function reminderDateFor(event: PlannerEvent, dateKey: string) {
  const { year, month, day } = parseDateKey(dateKey);
  const [hour, minute] = (event.startTime ?? '08:00').split(':').map(Number);
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  date.setMinutes(date.getMinutes() - (event.reminderMinutesBefore ?? 0));
  return date;
}

export function nextReminderAt(event: PlannerEvent, fromDate: string, now: Date): Date | null {
  if (event.reminderMinutesBefore === null) {
    return null;
  }
  let occurrence = nextOccurrenceOnOrAfter(event, fromDate);
  for (let step = 0; step < 12 && occurrence !== null; step += 1) {
    const at = reminderDateFor(event, occurrence);
    if (at.getTime() > now.getTime()) {
      return at;
    }
    if (event.recurrence === 'none') {
      return null;
    }
    occurrence = nextOccurrenceOnOrAfter(event, addDays(occurrence, 1));
  }
  return null;
}

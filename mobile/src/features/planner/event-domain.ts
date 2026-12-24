import type { PlannerEvent } from '@/features/planner/types';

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
    upcoming: sorted.filter((event) => event.eventDate >= today),
    past: sorted
      .filter((event) => event.eventDate < today)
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

import type {
  PlannerTask,
  PlannerTaskDraft,
  PlannerTaskPriority,
  PlannerTaskStatus,
} from '@/features/planner/types';

export const PLANNER_TITLE_MAX_LENGTH = 120;
export const PLANNER_DESCRIPTION_MAX_LENGTH = 1000;
const PLANNER_HOME_PREVIEW_LIMIT = 3;

const taskStatuses: PlannerTaskStatus[] = ['todo', 'in_progress', 'done'];
const taskPriorities: PlannerTaskPriority[] = ['low', 'medium', 'high'];
const plannerTimePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function isValidPlannerTime(value: string) {
  return plannerTimePattern.test(value);
}

function getZonedDateTimeParts(value: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(value);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value;
  const year = part('year');
  const month = part('month');
  const day = part('day');
  const hour = part('hour');
  const minute = part('minute');
  if (!year || !month || !day || !hour || !minute) {
    throw new Error('Zona waktu pengingat tidak valid.');
  }
  return {
    date: `${year}-${month}-${day}`,
    time: `${hour}:${minute}`,
    year: Number(year),
    month: Number(month),
    day: Number(day),
    hour: Number(hour),
    minute: Number(minute),
  };
}

export function getPlannerReminderFields(reminderAt: string, timeZone: string) {
  const instant = new Date(reminderAt);
  if (Number.isNaN(instant.getTime())) {
    throw new Error('Waktu pengingat tersimpan tidak valid.');
  }
  const parts = getZonedDateTimeParts(instant, timeZone);
  return { date: parts.date, time: parts.time };
}

export function createPlannerReminder(
  date: string,
  time: string,
  timeZone: string,
  now = new Date()
) {
  if (!isValidPlannerDate(date)) {
    throw new Error('Tanggal pengingat harus valid dengan format YYYY-MM-DD.');
  }
  if (!isValidPlannerTime(time)) {
    throw new Error('Jam pengingat harus valid dengan format HH:mm.');
  }
  if (!timeZone) {
    throw new Error('Zona waktu perangkat tidak tersedia.');
  }

  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const desiredAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  let timestamp = desiredAsUtc;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const zoned = getZonedDateTimeParts(new Date(timestamp), timeZone);
    const representedAsUtc = Date.UTC(
      zoned.year,
      zoned.month - 1,
      zoned.day,
      zoned.hour,
      zoned.minute
    );
    const difference = desiredAsUtc - representedAsUtc;
    timestamp += difference;
    if (difference === 0) {
      break;
    }
  }

  const reminderInstant = new Date(timestamp);
  const resolved = getZonedDateTimeParts(reminderInstant, timeZone);
  if (resolved.date !== date || resolved.time !== time) {
    throw new Error('Jam tersebut tidak tersedia pada zona waktu pilihan.');
  }
  if (reminderInstant.getTime() <= now.getTime()) {
    throw new Error('Waktu pengingat harus berada di masa depan.');
  }

  return {
    reminderAt: reminderInstant.toISOString(),
    reminderTime: time,
    reminderTimezone: timeZone,
  };
}

export function isValidPlannerDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1 || year > 9999) {
    return false;
  }
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validatePlannerTaskDraft(draft: PlannerTaskDraft): PlannerTaskDraft {
  const title = draft.title.trim();
  const description = draft.description?.trim() || null;
  const titleLength = Array.from(title).length;
  const descriptionLength = description ? Array.from(description).length : 0;

  if (titleLength === 0 || titleLength > PLANNER_TITLE_MAX_LENGTH) {
    throw new Error(`Judul tugas harus berisi 1-${PLANNER_TITLE_MAX_LENGTH} karakter.`);
  }
  if (descriptionLength > PLANNER_DESCRIPTION_MAX_LENGTH) {
    throw new Error(`Deskripsi maksimal ${PLANNER_DESCRIPTION_MAX_LENGTH} karakter.`);
  }
  if (!taskStatuses.includes(draft.status)) {
    throw new Error('Status tugas tidak valid.');
  }
  if (!taskPriorities.includes(draft.priority)) {
    throw new Error('Prioritas tugas tidak valid.');
  }
  if (draft.dueDate !== null && !isValidPlannerDate(draft.dueDate)) {
    throw new Error('Tanggal tenggat harus berupa tanggal yang valid dengan format YYYY-MM-DD.');
  }
  const reminderValues = [draft.reminderAt, draft.reminderTime, draft.reminderTimezone];
  if (reminderValues.some((value) => value !== null) && reminderValues.some((value) => value === null)) {
    throw new Error('Tanggal, jam, dan zona waktu pengingat harus diisi bersama.');
  }
  if (
    draft.reminderAt !== null &&
    (Number.isNaN(new Date(draft.reminderAt).getTime()) ||
      !isValidPlannerTime(draft.reminderTime ?? '') ||
      !draft.reminderTimezone)
  ) {
    throw new Error('Jadwal pengingat tidak valid.');
  }
  if (draft.reminderTimezone) {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: draft.reminderTimezone });
    } catch {
      throw new Error('Zona waktu pengingat tidak valid.');
    }
  }

  return { ...draft, title, description };
}

export function formatPlannerDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getPlannerHomePreview(tasks: PlannerTask[], today: string) {
  const activeTasks = tasks
    .filter((task) => task.status !== 'done' && task.dueDate !== null)
    .sort((first, second) => (first.dueDate ?? '').localeCompare(second.dueDate ?? ''));
  const dueTasks = activeTasks.filter((task) => (task.dueDate ?? '') <= today);
  const candidates = dueTasks.length > 0
    ? dueTasks
    : activeTasks.filter((task) => (task.dueDate ?? '') > today);

  return {
    tasks: candidates.slice(0, PLANNER_HOME_PREVIEW_LIMIT),
    totalCount: candidates.length,
    isUpcoming: dueTasks.length === 0,
  };
}

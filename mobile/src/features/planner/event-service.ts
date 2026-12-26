import { getSupabaseClient } from '@/lib/supabase';
import type {
  PlannerEvent,
  PlannerEventDraft,
  PlannerEventRecurrence,
} from '@/features/planner/types';

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Data agenda dari Supabase tidak valid.');
  }
  return value as Record<string, unknown>;
}

function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isTimeKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    return false;
  }
  return true;
}

function normalizeTime(value: unknown) {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value !== 'string') {
    return undefined;
  }
  const short = value.slice(0, 5);
  return isTimeKey(short) ? short : undefined;
}

const RECURRENCES: PlannerEventRecurrence[] = ['none', 'weekly', 'monthly', 'yearly'];

function isRecurrence(value: unknown): value is PlannerEventRecurrence {
  return typeof value === 'string' && RECURRENCES.includes(value as PlannerEventRecurrence);
}

function parseEvent(value: unknown): PlannerEvent {
  const row = asRecord(value);
  const id = typeof row.id === 'string' && row.id.length > 0 ? row.id : null;
  const title =
    typeof row.title === 'string' && row.title.trim().length > 0 && row.title.length <= 80
      ? row.title
      : null;
  const note =
    row.note === null
      ? null
      : typeof row.note === 'string' && row.note.length <= 200
        ? row.note
        : undefined;
  const eventDate = isDateKey(row.event_date) ? row.event_date : null;
  const startTime = normalizeTime(row.start_time);
  const endTime = normalizeTime(row.end_time);
  const recurrence = isRecurrence(row.recurrence) ? row.recurrence : null;
  const recurrenceUntil =
    row.recurrence_until === null
      ? null
      : isDateKey(row.recurrence_until)
        ? row.recurrence_until
        : undefined;
  const reminderValue = row.reminder_minutes_before;
  const reminderMinutesBefore =
    reminderValue === null
      ? null
      : typeof reminderValue === 'number' &&
          Number.isInteger(reminderValue) &&
          reminderValue >= 0 &&
          reminderValue <= 10080
        ? reminderValue
        : undefined;

  if (
    id === null ||
    title === null ||
    note === undefined ||
    eventDate === null ||
    startTime === undefined ||
    endTime === undefined ||
    recurrence === null ||
    recurrenceUntil === undefined ||
    reminderMinutesBefore === undefined
  ) {
    throw new Error('Kolom agenda dari Supabase tidak valid.');
  }

  return {
    id,
    title,
    note,
    eventDate,
    startTime,
    endTime,
    recurrence,
    recurrenceUntil,
    reminderMinutesBefore,
  };
}

export async function loadPlannerEvents(): Promise<PlannerEvent[]> {
  const { data, error } = await getSupabaseClient()
    .from('app_events')
    .select(
      'id, title, note, event_date, start_time, end_time, recurrence, recurrence_until, reminder_minutes_before'
    )
    .order('event_date', { ascending: true })
    .order('start_time', { ascending: true, nullsFirst: true });

  if (error) {
    throw error;
  }
  if (!Array.isArray(data)) {
    throw new Error('Daftar agenda dari Supabase tidak valid.');
  }

  return data.map(parseEvent);
}

function validateDraft(draft: PlannerEventDraft) {
  const title = draft.title.trim();
  if (title.length === 0 || title.length > 80) {
    throw new Error('Judul agenda harus berisi 1 sampai 80 karakter.');
  }
  if (!isDateKey(draft.eventDate)) {
    throw new Error('Tanggal agenda tidak valid. Gunakan format YYYY-MM-DD.');
  }
  if (draft.note !== null && draft.note.trim().length > 200) {
    throw new Error('Catatan maksimal 200 karakter.');
  }
  if (draft.startTime !== null && !isTimeKey(draft.startTime)) {
    throw new Error('Jam mulai tidak valid. Gunakan format HH:MM.');
  }
  if (draft.endTime !== null && draft.startTime === null) {
    throw new Error('Jam selesai membutuhkan jam mulai.');
  }
  if (draft.endTime !== null && !isTimeKey(draft.endTime)) {
    throw new Error('Jam selesai tidak valid. Gunakan format HH:MM.');
  }
  if (draft.endTime !== null && draft.startTime !== null && draft.endTime <= draft.startTime) {
    throw new Error('Jam selesai harus setelah jam mulai.');
  }
  if (!isRecurrence(draft.recurrence)) {
    throw new Error('Pola pengulangan agenda tidak valid.');
  }
  if (draft.recurrenceUntil !== null) {
    if (draft.recurrence === 'none') {
      throw new Error('Tanggal akhir pengulangan hanya berlaku untuk agenda berulang.');
    }
    if (!isDateKey(draft.recurrenceUntil)) {
      throw new Error('Tanggal akhir pengulangan tidak valid. Gunakan format YYYY-MM-DD.');
    }
    if (draft.recurrenceUntil < draft.eventDate) {
      throw new Error('Tanggal akhir pengulangan tidak boleh sebelum tanggal agenda.');
    }
  }
  if (
    draft.reminderMinutesBefore !== null &&
    (!Number.isInteger(draft.reminderMinutesBefore) ||
      draft.reminderMinutesBefore < 0 ||
      draft.reminderMinutesBefore > 10080)
  ) {
    throw new Error('Pengingat harus antara 0 dan 10080 menit sebelum acara.');
  }
}

export async function savePlannerEvent(draft: PlannerEventDraft, eventId?: string) {
  validateDraft(draft);
  const values = {
    title: draft.title.trim(),
    note: draft.note === null || draft.note.trim().length === 0 ? null : draft.note.trim(),
    event_date: draft.eventDate,
    start_time: draft.startTime,
    end_time: draft.endTime,
    recurrence: draft.recurrence,
    recurrence_until: draft.recurrenceUntil,
    reminder_minutes_before: draft.reminderMinutesBefore,
  };
  const supabase = getSupabaseClient();

  if (eventId) {
    const { data, error } = await supabase
      .from('app_events')
      .update(values)
      .eq('id', eventId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      throw new Error('Agenda tidak ditemukan atau tidak dapat diperbarui.');
    }
    return;
  }

  const { error } = await supabase.from('app_events').insert(values);
  if (error) {
    throw error;
  }
}

export async function deletePlannerEvent(eventId: string) {
  const { data, error } = await getSupabaseClient()
    .from('app_events')
    .delete()
    .eq('id', eventId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    throw new Error('Agenda tidak ditemukan atau tidak dapat dihapus.');
  }
}

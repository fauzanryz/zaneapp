import { getSupabaseClient } from '@/lib/supabase';
import {
  isValidPlannerDate,
  isValidPlannerTime,
  validatePlannerTaskDraft,
} from '@/features/planner/planner-domain';
import type {
  PlannerTask,
  PlannerTaskDraft,
  PlannerTaskPriority,
  PlannerTaskStatus,
} from '@/features/planner/types';

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Data tugas dari Supabase tidak valid.');
  }
  return value as Record<string, unknown>;
}

function readString(value: unknown, column: string) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`Kolom ${column} dari Supabase tidak valid.`);
  }
  return value;
}

function readTaskStatus(value: unknown): PlannerTaskStatus {
  if (value === 'todo' || value === 'in_progress' || value === 'done') {
    return value;
  }
  throw new Error('Status tugas dari Supabase tidak valid.');
}

function readTaskPriority(value: unknown): PlannerTaskPriority {
  if (value === 'low' || value === 'medium' || value === 'high') {
    return value;
  }
  throw new Error('Prioritas tugas dari Supabase tidak valid.');
}

function parseTask(value: unknown): PlannerTask {
  const row = asRecord(value);
  const status = readTaskStatus(row.status);
  const priority = readTaskPriority(row.priority);
  const dueDate = row.due_date;
  const description = row.description;
  const reminderAtValue = row.reminder_at;
  const reminderTimeValue = row.reminder_time;
  const reminderTimezoneValue = row.reminder_timezone;

  if (dueDate !== null && (typeof dueDate !== 'string' || !isValidPlannerDate(dueDate))) {
    throw new Error('Tanggal tenggat dari Supabase tidak valid.');
  }
  if (description !== null && typeof description !== 'string') {
    throw new Error('Deskripsi tugas dari Supabase tidak valid.');
  }
  const reminderAt =
    reminderAtValue === null ? null : readString(reminderAtValue, 'reminder_at');
  const reminderTime =
    reminderTimeValue === null ? null : readString(reminderTimeValue, 'reminder_time');
  const reminderTimezone =
    reminderTimezoneValue === null
      ? null
      : readString(reminderTimezoneValue, 'reminder_timezone');
  const hasReminder = reminderAt !== null || reminderTime !== null || reminderTimezone !== null;
  if (hasReminder && (reminderAt === null || reminderTime === null || reminderTimezone === null)) {
    throw new Error('Jadwal pengingat dari Supabase tidak lengkap.');
  }
  if (
    reminderAt !== null &&
    (Number.isNaN(new Date(reminderAt).getTime()) ||
      !isValidPlannerTime(reminderTime?.slice(0, 5) ?? ''))
  ) {
    throw new Error('Jadwal pengingat dari Supabase tidak valid.');
  }
  if (reminderTimezone !== null) {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: reminderTimezone });
    } catch {
      throw new Error('Zona waktu pengingat dari Supabase tidak valid.');
    }
  }

  return {
    id: readString(row.id, 'id'),
    title: readString(row.title, 'title'),
    description,
    status,
    priority,
    dueDate,
    reminderAt,
    reminderTime: reminderTime?.slice(0, 5) ?? null,
    reminderTimezone,
    createdAt: readString(row.created_at, 'created_at'),
  };
}

export async function loadPlannerTasks(): Promise<PlannerTask[]> {
  const { data, error } = await getSupabaseClient()
    .from('app_tasks')
    .select('*')
    .order('due_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Daftar tugas gagal dimuat: ${error.message}`);
  }
  return data.map(parseTask);
}

export async function savePlannerTask(draft: PlannerTaskDraft, taskId?: string) {
  const validatedDraft = validatePlannerTaskDraft(draft);
  const client = getSupabaseClient();
  const values = {
    title: validatedDraft.title,
    description: validatedDraft.description,
    status: validatedDraft.status,
    priority: validatedDraft.priority,
    due_date: validatedDraft.dueDate,
    reminder_at: validatedDraft.reminderAt,
    reminder_time: validatedDraft.reminderTime,
    reminder_timezone: validatedDraft.reminderTimezone,
  };

  const result = taskId
    ? await client.from('app_tasks').update(values).eq('id', taskId).select('*').maybeSingle()
    : await client.from('app_tasks').insert(values).select('*').single();

  if (result.error) {
    throw new Error(`Tugas gagal disimpan: ${result.error.message}`);
  }
  if (!result.data) {
    throw new Error('Tugas tidak ditemukan atau tidak dapat diperbarui.');
  }
  return parseTask(result.data);
}

export async function setPlannerTaskStatus(taskId: string, status: PlannerTaskStatus) {
  const { data, error } = await getSupabaseClient()
    .from('app_tasks')
    .update({ status })
    .eq('id', taskId)
    .select('*')
    .maybeSingle();

  if (error) {
    throw new Error(`Status tugas gagal diperbarui: ${error.message}`);
  }
  if (!data) {
    throw new Error('Tugas tidak ditemukan atau tidak dapat diperbarui.');
  }
  return parseTask(data);
}

export async function deletePlannerTask(taskId: string) {
  const { data, error } = await getSupabaseClient()
    .from('app_tasks')
    .delete()
    .eq('id', taskId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw new Error(`Tugas gagal dihapus: ${error.message}`);
  }
  if (!data) {
    throw new Error('Tugas tidak ditemukan atau tidak dapat dihapus.');
  }
}

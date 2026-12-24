import { getSupabaseClient } from '@/lib/supabase';
import type { PlannerNote, PlannerNoteDraft } from '@/features/planner/types';

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Data catatan dari Supabase tidak valid.');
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

function parseNote(value: unknown): PlannerNote {
  const row = asRecord(value);
  const id = typeof row.id === 'string' && row.id.length > 0 ? row.id : null;
  const title =
    row.title === null
      ? null
      : typeof row.title === 'string' && row.title.trim().length > 0 && row.title.length <= 80
        ? row.title
        : undefined;
  const body =
    typeof row.body === 'string' && row.body.trim().length > 0 && row.body.length <= 2000
      ? row.body
      : null;
  const noteDate = isDateKey(row.note_date) ? row.note_date : null;

  if (id === null || title === undefined || body === null || noteDate === null) {
    throw new Error('Kolom catatan dari Supabase tidak valid.');
  }

  return { id, title, body, noteDate };
}

export async function loadPlannerNotes(): Promise<PlannerNote[]> {
  const { data, error } = await getSupabaseClient()
    .from('app_notes')
    .select('id, title, body, note_date')
    .order('note_date', { ascending: false });

  if (error) {
    throw error;
  }
  if (!Array.isArray(data)) {
    throw new Error('Daftar catatan dari Supabase tidak valid.');
  }

  return data.map(parseNote);
}

function validateDraft(draft: PlannerNoteDraft) {
  const body = draft.body.trim();
  if (body.length === 0 || body.length > 2000) {
    throw new Error('Isi catatan harus berisi 1 sampai 2000 karakter.');
  }
  if (draft.title !== null && (draft.title.trim().length === 0 || draft.title.trim().length > 80)) {
    throw new Error('Judul catatan maksimal 80 karakter.');
  }
  if (!isDateKey(draft.noteDate)) {
    throw new Error('Tanggal catatan tidak valid. Gunakan format YYYY-MM-DD.');
  }
}

export async function savePlannerNote(draft: PlannerNoteDraft, noteId?: string) {
  validateDraft(draft);
  const values = {
    title: draft.title === null || draft.title.trim().length === 0 ? null : draft.title.trim(),
    body: draft.body.trim(),
    note_date: draft.noteDate,
  };
  const supabase = getSupabaseClient();

  if (noteId) {
    const { data, error } = await supabase
      .from('app_notes')
      .update(values)
      .eq('id', noteId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      throw new Error('Catatan tidak ditemukan atau tidak dapat diperbarui.');
    }
    return;
  }

  const { error } = await supabase.from('app_notes').insert(values);
  if (error) {
    throw error;
  }
}

export async function deletePlannerNote(noteId: string) {
  const { data, error } = await getSupabaseClient()
    .from('app_notes')
    .delete()
    .eq('id', noteId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }
  if (!data) {
    throw new Error('Catatan tidak ditemukan atau tidak dapat dihapus.');
  }
}

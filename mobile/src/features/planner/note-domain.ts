import type { PlannerNote } from '@/features/planner/types';

export function sortNotes(notes: PlannerNote[]) {
  return [...notes].sort((left, right) => {
    if (left.noteDate !== right.noteDate) {
      return left.noteDate < right.noteDate ? 1 : -1;
    }
    return left.body.localeCompare(right.body, 'id-ID');
  });
}

export function groupNotesByDate(notes: PlannerNote[]) {
  const sorted = sortNotes(notes);
  const groups: { date: string; notes: PlannerNote[] }[] = [];
  for (const note of sorted) {
    const last = groups[groups.length - 1];
    if (last && last.date === note.noteDate) {
      last.notes.push(note);
    } else {
      groups.push({ date: note.noteDate, notes: [note] });
    }
  }
  return groups;
}

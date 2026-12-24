import test from 'node:test';
import assert from 'node:assert/strict';

import { groupNotesByDate, sortNotes } from './note-domain.ts';

const notes = [
  { id: 'a', title: null, body: 'Ide kedua', noteDate: '2026-12-22' },
  { id: 'b', title: 'Pagi', body: 'Rencana', noteDate: '2026-12-24' },
  { id: 'c', title: null, body: 'Lama', noteDate: '2026-12-20' },
  { id: 'd', title: null, body: 'Ide ketiga', noteDate: '2026-12-22' },
];

test('sorts notes newest date first', () => {
  assert.deepEqual(
    sortNotes(notes).map((note) => note.id),
    ['b', 'a', 'd', 'c']
  );
});

test('groups notes by date keeping order inside a group', () => {
  const groups = groupNotesByDate(notes);
  assert.deepEqual(
    groups.map((group) => group.date),
    ['2026-12-24', '2026-12-22', '2026-12-20']
  );
  assert.deepEqual(
    groups[1].notes.map((note) => note.id),
    ['a', 'd']
  );
});

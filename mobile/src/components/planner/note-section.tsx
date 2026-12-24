import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Text, View } from 'react-native';

import { NoteForm } from '@/components/planner/note-form';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import { groupNotesByDate } from '@/features/planner/note-domain';
import {
  deletePlannerNote,
  loadPlannerNotes,
  savePlannerNote,
} from '@/features/planner/note-service';
import type { PlannerNote, PlannerNoteDraft } from '@/features/planner/types';

function formatDateKey(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day, 12));
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Catatan gagal dimuat. Coba lagi.';
}

export function NoteSection() {
  const [notes, setNotes] = useState<PlannerNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editingNote, setEditingNote] = useState<PlannerNote>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    void loadPlannerNotes()
      .then((loaded) => {
        if (isMounted) {
          setNotes(loaded);
          setError(null);
        }
      })
      .catch((loadError: unknown) => {
        if (isMounted) {
          setError(getErrorMessage(loadError));
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [reloadKey]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadKey((current) => current + 1);
  }, []);

  const groups = useMemo(() => groupNotesByDate(notes), [notes]);

  async function saveNote(draft: PlannerNoteDraft, noteId?: string) {
    await savePlannerNote(draft, noteId);
    setIsFormOpen(false);
    setEditingNote(undefined);
    setNotice(noteId ? 'Catatan berhasil diperbarui.' : 'Catatan berhasil disimpan.');
    refresh();
  }

  async function removeNote(note: PlannerNote) {
    setDeletingId(note.id);
    setError(null);
    try {
      await deletePlannerNote(note.id);
      setNotice('Catatan berhasil dihapus.');
      refresh();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setDeletingId(null);
    }
  }

  function confirmDelete(note: PlannerNote) {
    const message = 'Catatan ini dihapus permanen. Tugas dan agenda tidak terpengaruh.';
    const action = () => void removeNote(note);
    if (Platform.OS === 'web') {
      if (globalThis.confirm('Hapus catatan?\n\n' + message)) {
        action();
      }
      return;
    }
    Alert.alert('Hapus catatan?', message, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: action },
    ]);
  }

  return (
    <View className="gap-3">
      <SectionHeader
        description="Catatan pribadi bebas dengan tanggal. Terpisah dari tugas dan agenda."
        right={
          <Button
            accessibilityLabel="Tambah catatan"
            onPress={() => {
              setNotice(null);
              setEditingNote(undefined);
              setIsFormOpen(true);
            }}
            size="sm">
            <Text className="text-primary-foreground">Tambah</Text>
          </Button>
        }
        title="Catatan"
      />

      {notice ? <Notice message={notice} /> : null}

      {error ? (
        <Card variant="subtle" className="gap-3 px-4 py-4">
          <Notice message={error} tone="error" />
          <Button onPress={refresh} variant="outline">
            <Text className="text-foreground">Coba lagi</Text>
          </Button>
        </Card>
      ) : isLoading ? (
        <View className="items-center gap-2 py-5">
          <ActivityIndicator />
          <Text className="text-xs text-muted-foreground">Memuat catatan...</Text>
        </View>
      ) : groups.length === 0 ? (
        <Card variant="subtle" className="px-4 py-4">
          <Text className="text-sm leading-5 text-muted-foreground">
            Belum ada catatan. Tulis apa saja yang ingin kamu ingat.
          </Text>
        </Card>
      ) : (
        groups.map((group) => (
          <View className="gap-3" key={group.date}>
            <Text className="text-xs font-medium text-muted-foreground">
              {formatDateKey(group.date)}
            </Text>
            {group.notes.map((note) => {
              const isDeleting = deletingId === note.id;
              return (
                <Card className="gap-3 px-4 py-4" key={note.id}>
                  {note.title ? (
                    <Text className="text-base font-semibold text-foreground">{note.title}</Text>
                  ) : null}
                  <Text className="text-sm leading-6 text-foreground">{note.body}</Text>
                  <View className="flex-row flex-wrap justify-end gap-2">
                    <Button
                      disabled={isDeleting}
                      onPress={() => {
                        setNotice(null);
                        setEditingNote(note);
                        setIsFormOpen(true);
                      }}
                      size="sm"
                      variant="outline">
                      <Text className="text-foreground">Edit</Text>
                    </Button>
                    <Button
                      disabled={isDeleting}
                      onPress={() => confirmDelete(note)}
                      size="sm"
                      variant="ghost">
                      <Text className="text-destructive">
                        {isDeleting ? 'Menghapus...' : 'Hapus'}
                      </Text>
                    </Button>
                  </View>
                </Card>
              );
            })}
          </View>
        ))
      )}

      {isFormOpen ? (
        <NoteForm
          note={editingNote}
          onClose={() => {
            setIsFormOpen(false);
            setEditingNote(undefined);
          }}
          onSave={saveNote}
        />
      ) : null}
    </View>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { NoteForm } from '@/components/planner/note-form';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { IconButton } from '@/components/ui/icon-button';
import { SectionHeader } from '@/components/ui/section-header';
import { groupNotesByDate } from '@/features/planner/note-domain';
import {
  deletePlannerNote,
  loadPlannerNotes,
  savePlannerNote,
} from '@/features/planner/note-service';
import type { PlannerNote, PlannerNoteDraft } from '@/features/planner/types';

import { Text } from '@/components/ui/text';
import { Skeleton } from '@/components/ui/skeleton';
import { SymbolView } from '@/components/ui/icon';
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
          <IconButton
            label="Tambah catatan"
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            onPress={() => {
              setNotice(null);
              setEditingNote(undefined);
              setIsFormOpen(true);
            }}
            variant="solid"
          />
        }
        title="Catatan"
      />

      {notice ? <Notice message={notice} /> : null}

      {error ? (
        <Card variant="subtle" className="gap-3 px-4 py-4">
          <Notice message={error} tone="error" />
          <Button onPress={refresh} size="sm" variant="outline">
            <Text className="text-foreground">Coba lagi</Text>
          </Button>
        </Card>
      ) : isLoading ? (
        <Card variant="subtle" className="gap-3 px-4 py-4">
            <View className="flex-row items-center gap-3">
              <Skeleton height={36} width={36} />
              <View className="flex-1 gap-1.5">
                <Skeleton width="55%" />
                <Skeleton height={10} width="35%" />
              </View>
            </View>
            <View className="flex-row items-center gap-3">
              <Skeleton height={36} width={36} />
              <View className="flex-1 gap-1.5">
                <Skeleton width="45%" />
                <Skeleton height={10} width="30%" />
              </View>
            </View>
          </Card>
      ) : groups.length === 0 ? (
        <Card variant="subtle" className="flex-row items-center gap-3 px-4 py-4">
          <View className="h-10 w-10 items-center justify-center rounded-full border border-border bg-card">
            <SymbolView name={{ ios: 'note.text', android: 'description', web: 'description' }} size={18} tintColor="#233D4D" />
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-sm font-semibold text-foreground">Belum ada catatan</Text>
            <Text className="text-[13px] leading-5 text-muted-foreground">
              Belum ada catatan. Tulis apa saja yang ingin kamu ingat lewat tombol +.
            </Text>
          </View>
        </Card>
      ) : (
        groups.map((group) => (
          <View className="gap-2" key={group.date}>
            <Text className="px-1 text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
              {formatDateKey(group.date)}
            </Text>
            <Card className="gap-0 overflow-hidden px-0 py-0">
              {group.notes.map((note, index) => {
                const isDeleting = deletingId === note.id;
                return (
                  <View
                    className={`gap-2 px-4 py-3 ${index > 0 ? 'border-t border-border' : ''}`}
                    key={note.id}>
                    <View className="flex-row items-start gap-2">
                      <View className="min-w-0 flex-1 gap-0.5">
                        {note.title ? (
                          <Text className="text-[15px] font-medium text-foreground">
                            {note.title}
                          </Text>
                        ) : null}
                        <Text className="text-sm leading-5 text-muted-foreground">
                          {note.body}
                        </Text>
                      </View>
                      <IconButton
                        disabled={isDeleting}
                        label={`Edit catatan ${note.title ?? ''}`.trim()}
                        name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                        onPress={() => {
                          setNotice(null);
                          setEditingNote(note);
                          setIsFormOpen(true);
                        }}
                        tone="muted"
                      />
                      <IconButton
                        disabled={isDeleting}
                        label={`Hapus catatan ${note.title ?? ''}`.trim()}
                        name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                        onPress={() => confirmDelete(note)}
                        tone="destructive"
                      />
                    </View>
                  </View>
                );
              })}
            </Card>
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

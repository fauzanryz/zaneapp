import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { SymbolView } from '@/components/ui/icon';
import { SectionHeader } from '@/components/ui/section-header';
import { EmptyState } from '@/components/ui/empty-state';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TaskForm } from '@/components/planner/task-form';
import { ListCard, ListRow } from '@/components/list-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { registerTaskReminderDevice } from '@/features/planner/reminder-device';
import {
  deletePlannerTask,
  loadPlannerTasks,
  savePlannerTask,
  setPlannerTaskStatus,
} from '@/features/planner/planner-service';
import { formatPlannerDate } from '@/features/planner/planner-domain';
import type {
  PlannerTask,
  PlannerTaskDraft,
  PlannerTaskFilter,
  PlannerTaskStatus,
} from '@/features/planner/types';

import { Text } from '@/components/ui/text';
const filters: { value: PlannerTaskFilter; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'active', label: 'Aktif' },
  { value: 'done', label: 'Selesai' },
];

const statusLabels: Record<PlannerTaskStatus, string> = {
  todo: 'Belum dikerjakan',
  in_progress: 'Sedang dikerjakan',
  done: 'Selesai',
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Planner gagal dimuat. Coba lagi.';
}

function getLocalTodayKey() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
}

function getNextStatus(status: PlannerTaskStatus): PlannerTaskStatus {
  if (status === 'todo') {
    return 'in_progress';
  }
  return status === 'in_progress' ? 'done' : 'todo';
}

type PlannerScreenProps = {
  onClose: () => void;
  onTasksChanged: () => void;
  isModal?: boolean;
};

export function PlannerScreen({ onClose, onTasksChanged, isModal = true }: PlannerScreenProps) {
  const [tasks, setTasks] = useState<PlannerTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [filter, setFilter] = useState<PlannerTaskFilter>('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<PlannerTask>();

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setTasks(await loadPlannerTasks());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isActive = true;
    loadPlannerTasks()
      .then((loadedTasks) => {
        if (isActive) {
          setTasks(loadedTasks);
        }
      })
      .catch((loadError: unknown) => {
        if (isActive) {
          setError(getErrorMessage(loadError));
        }
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const visibleTasks = useMemo(() => {
    if (filter === 'active') {
      return tasks.filter((task) => task.status !== 'done');
    }
    if (filter === 'done') {
      return tasks.filter((task) => task.status === 'done');
    }
    return tasks;
  }, [filter, tasks]);
  const filterCounts = {
    all: tasks.length,
    active: tasks.filter((task) => task.status !== 'done').length,
    done: tasks.filter((task) => task.status === 'done').length,
  };
  const todayKey = getLocalTodayKey();

  async function saveTask(draft: PlannerTaskDraft, taskId?: string) {
    if (Platform.OS !== 'web' && draft.reminderAt && draft.status !== 'done') {
      await registerTaskReminderDevice();
    }
    const savedTask = await savePlannerTask(draft, taskId);
    setTasks((currentTasks) => {
      const remaining = currentTasks.filter((task) => task.id !== savedTask.id);
      return [savedTask, ...remaining].sort((a, b) => {
        if (a.dueDate === null && b.dueDate !== null) return 1;
        if (a.dueDate !== null && b.dueDate === null) return -1;
        return (a.dueDate ?? '').localeCompare(b.dueDate ?? '') ||
          b.createdAt.localeCompare(a.createdAt);
      });
    });
    setIsFormOpen(false);
    setEditingTask(undefined);
    setNotice(
      draft.reminderAt && savedTask.status === 'done'
        ? 'Tugas selesai; pengingat harian dihentikan.'
        : taskId
          ? 'Tugas berhasil diperbarui.'
          : 'Tugas berhasil ditambahkan.'
    );
    setError(null);
    onTasksChanged();
  }

  async function updateStatus(task: PlannerTask) {
    setBusyTaskId(task.id);
    setError(null);
    setNotice(null);
    try {
      const updatedTask = await setPlannerTaskStatus(task.id, getNextStatus(task.status));
      setTasks((currentTasks) =>
        currentTasks.map((currentTask) =>
          currentTask.id === task.id ? updatedTask : currentTask
        )
      );
      setNotice(
        task.reminderAt && updatedTask.status === 'done'
          ? 'Tugas selesai; pengingat harian dihentikan.'
          : `Status tugas diperbarui: ${statusLabels[updatedTask.status]}.`
      );
      onTasksChanged();
    } catch (actionError) {
      setError(getErrorMessage(actionError));
    } finally {
      setBusyTaskId(null);
    }
  }

  async function removeTask(task: PlannerTask) {
    setBusyTaskId(task.id);
    setError(null);
    setNotice(null);
    try {
      await deletePlannerTask(task.id);
      setTasks((currentTasks) => currentTasks.filter((currentTask) => currentTask.id !== task.id));
      setNotice('Tugas berhasil dihapus.');
      onTasksChanged();
    } catch (actionError) {
      setError(getErrorMessage(actionError));
    } finally {
      setBusyTaskId(null);
    }
  }

  function closeTaskForm() {
    setIsFormOpen(false);
    setEditingTask(undefined);
  }

  function confirmDelete(task: PlannerTask) {
    const action = () => void removeTask(task);
    if (Platform.OS === 'web') {
      if (globalThis.confirm(`Hapus tugas "${task.title}"?`)) {
        action();
      }
      return;
    }
    Alert.alert('Hapus tugas?', `Tugas "${task.title}" akan dihapus permanen.`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: action },
    ]);
  }

  const groupedTasks = (() => {
    const buckets: { key: string; label: string; tasks: PlannerTask[] }[] = [
      { key: 'overdue', label: 'Terlambat', tasks: [] },
      { key: 'today', label: 'Hari ini', tasks: [] },
      { key: 'upcoming', label: 'Mendatang', tasks: [] },
      { key: 'undated', label: 'Tanpa tenggat', tasks: [] },
      { key: 'done', label: 'Selesai', tasks: [] },
    ];
    for (const task of visibleTasks) {
      if (task.status === 'done') buckets[4].tasks.push(task);
      else if (!task.dueDate) buckets[3].tasks.push(task);
      else if (task.dueDate < todayKey) buckets[0].tasks.push(task);
      else if (task.dueDate === todayKey) buckets[1].tasks.push(task);
      else buckets[2].tasks.push(task);
    }
    return buckets.filter((bucket) => bucket.tasks.length > 0);
  })();

  function renderTask(task: PlannerTask) {
    const isBusy = busyTaskId === task.id;
    const isDone = task.status === 'done';
    const meta = [
      task.dueDate ? formatPlannerDate(task.dueDate) : null,
      task.priority === 'high' ? 'Prioritas tinggi' : task.priority === 'medium' ? null : 'Prioritas rendah',
      task.reminderTime ? `Pengingat ${task.reminderTime}` : null,
    ]
      .filter(Boolean)
      .join(' · ');
    return (
      <ListRow
        divider={false}
        key={task.id}
        leading={
          <Pressable
            accessibilityLabel={
              isDone
                ? 'Tandai belum dikerjakan'
                : task.status === 'in_progress'
                  ? 'Tandai selesai'
                  : 'Mulai kerjakan'
            }
            accessibilityRole="button"
            disabled={isBusy}
            hitSlop={6}
            onPress={() => void updateStatus(task)}>
            {isBusy ? (
              <ActivityIndicator size="small" color="#0F2F52" />
            ) : (
              <SymbolView
                name={
                  isDone
                    ? { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }
                    : task.status === 'in_progress'
                      ? { ios: 'circle.lefthalf.filled', android: 'contrast', web: 'contrast' }
                      : { ios: 'circle', android: 'radio_button_unchecked', web: 'radio_button_unchecked' }
                }
                size={22}
                tintColor={isDone ? '#0F2F52' : '#1F2933'}
              />
            )}
          </Pressable>
        }
        right={
          <View className="flex-row items-center gap-1">
            <Pressable
              accessibilityLabel={`Edit tugas ${task.title}`}
              accessibilityRole="button"
              className="h-10 w-10 items-center justify-center rounded-full active:bg-secondary"
              disabled={isBusy}
              hitSlop={4}
              onPress={() => {
                setEditingTask(task);
                setIsFormOpen(true);
              }}>
              <SymbolView
                name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                size={18}
                tintColor="#636E7B"
              />
            </Pressable>
            <Pressable
              accessibilityLabel={`Hapus tugas ${task.title}`}
              accessibilityRole="button"
              className="h-10 w-10 items-center justify-center rounded-full active:bg-secondary"
              disabled={isBusy}
              hitSlop={4}
              onPress={() => confirmDelete(task)}>
              <SymbolView
                name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                size={18}
                tintColor="#8E2434"
              />
            </Pressable>
          </View>
        }
        subtitle={meta || (task.description ?? undefined)}
        title={task.title}
      />
    );
  }

  const listContent = (
    <>
      {isModal ? (
        <View className="flex-row items-start justify-between gap-4">
          <View className="flex-1 gap-1">
            <Text accessibilityRole="header" className="text-[22px] font-semibold leading-7 tracking-[-0.02em] text-foreground">
              Tugas harian
            </Text>
            <Text className="text-[13px] leading-5 text-muted-foreground">
              Atur tugas pribadi, tenggat, dan pengingat harian.
            </Text>
          </View>
          <Pressable
            accessibilityLabel="Tutup"
            accessibilityRole="button"
            className="h-10 w-10 items-center justify-center rounded-full bg-card active:scale-[0.97] active:opacity-75"
            hitSlop={8}
            onPress={onClose}>
            <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} size={18} tintColor="#1F2933" />
          </Pressable>
        </View>
      ) : null}

      <View className="overflow-hidden rounded-2xl border border-border bg-card">
        <View className="h-1 w-full bg-highlight" />
        <View className="flex-row items-center justify-between gap-3 px-4 py-3">
          <View className="flex-row items-center gap-2">
            <View className="h-7 w-7 items-center justify-center rounded-full bg-secondary">
              <SymbolView
                name={{ ios: 'checklist', android: 'checklist', web: 'checklist' }}
                size={14}
                tintColor="#0F2F52"
              />
            </View>
            <Text className="text-[13px] font-medium text-muted-foreground">Ringkasan tugas</Text>
          </View>
          <Text className="text-[13px] text-muted-foreground">
            <Text className="text-[15px] font-semibold text-foreground">{filterCounts.active}</Text> aktif ·{' '}
            <Text className="text-[15px] font-semibold text-foreground">{filterCounts.done}</Text> selesai
          </Text>
        </View>
      </View>

      <View className="flex-row items-center gap-3">
        <View
          accessibilityRole="tablist"
          className="h-11 flex-1 flex-row items-center gap-1 rounded-full border border-border bg-card p-1">
          {filters.map((option) => {
            const isActive = filter === option.value;
            return (
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                className={`h-full flex-1 flex-row items-center justify-center gap-1.5 rounded-full px-2 active:scale-[0.97] active:opacity-80 ${
                  isActive ? 'bg-brand' : ''
                }`}
                key={option.value}
                onPress={() => setFilter(option.value)}>
                <Text
                  className={`text-[13px] ${
                    isActive ? 'font-semibold text-primary-foreground' : 'font-medium text-muted-foreground'
                  }`}>
                  {option.label}
                </Text>
                <Text
                  className={`text-[13px] ${
                    isActive ? 'font-semibold text-white/70' : 'font-medium text-muted-foreground'
                  }`}>
                  {filterCounts[option.value]}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          accessibilityLabel="Tambah tugas"
          accessibilityRole="button"
          className="h-10 w-10 items-center justify-center rounded-full bg-primary active:opacity-80"
          hitSlop={6}
          onPress={() => {
            setEditingTask(undefined);
            setIsFormOpen(true);
          }}>
          <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} size={20} tintColor="#ffffff" />
        </Pressable>
      </View>

      {notice ? <Notice message={notice} /> : null}
      {error ? (
        <View className="gap-3">
          <Notice message={error} tone="error" />
          <Button onPress={() => void refresh()} variant="outline">
            <Text className="text-foreground">Coba lagi</Text>
          </Button>
        </View>
      ) : null}

      {isLoading ? (
        <ListCard>
          {[0, 1, 2].map((index) => (
            <View
              className={`h-14 flex-row items-center gap-3 px-4 ${index > 0 ? 'border-t border-border' : ''}`}
              key={index}>
              <Skeleton height={24} width={24} />
              <View className="flex-1 gap-1.5">
                <Skeleton width="60%" />
                <Skeleton height={10} width="35%" />
              </View>
            </View>
          ))}
        </ListCard>
      ) : error && tasks.length === 0 ? null : groupedTasks.length > 0 ? (
        <View className="gap-4">
          {groupedTasks.map((group) => (
            <View className="gap-2" key={group.key}>
              <SectionHeader title={group.label} />
              <ListCard>
                {group.tasks.map((task, index) => (
                  <View className={index > 0 ? 'border-t border-border' : ''} key={task.id}>
                    {renderTask(task)}
                  </View>
                ))}
              </ListCard>
            </View>
          ))}
        </View>
      ) : (
        <EmptyState
          align="center"
          description={
            filter === 'all'
              ? 'Tambahkan tugas pertama agar rencanamu mudah dilihat.'
              : 'Tugas dengan filter ini akan muncul di sini.'
          }
          icon={{ ios: 'checklist', android: 'checklist', web: 'checklist' }}
          title={
            filter === 'done'
              ? 'Belum ada tugas selesai'
              : filter === 'active'
                ? 'Tidak ada tugas aktif'
                : 'Belum ada tugas'
          }
        />
      )}
    </>
  );

  if (!isModal) {
    return isFormOpen ? (
      <TaskForm
        onClose={closeTaskForm}
        onSave={saveTask}
        task={editingTask}
      />
    ) : (
      <View className="gap-5">{listContent}</View>
    );
  }

  const content = (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'bottom']}>
      {isFormOpen ? (
        <TaskForm
          onClose={closeTaskForm}
          onSave={saveTask}
          task={editingTask}
        />
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerClassName="mx-auto w-full max-w-[680px] gap-4 px-5 pb-6 pt-4"
          keyboardShouldPersistTaps="handled">
          {listContent}
        </ScrollView>
      )}
    </SafeAreaView>
  );

  return isModal ? (
    <Modal
      animationType="slide"
      onRequestClose={() => (isFormOpen ? closeTaskForm() : onClose())}
      presentationStyle="pageSheet"
      visible>
      {content}
    </Modal>
  ) : content;
}

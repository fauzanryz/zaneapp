import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TaskForm } from '@/components/planner/task-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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

const priorityLabels = {
  low: 'Rendah',
  medium: 'Sedang',
  high: 'Tinggi',
} as const;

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

  const listContent = (
    <>
      {isModal ? (
        <View className="flex-row items-start justify-between gap-4">
          <View className="flex-1 gap-1">
            <Text accessibilityRole="header" className="text-[26px] font-semibold leading-8 tracking-[-0.02em] text-foreground">
              Tugas harian
            </Text>
            <Text className="text-sm leading-5 text-muted-foreground">
              Atur tugas pribadi, tenggat, dan pengingat harian.
            </Text>
          </View>
          <Button onPress={onClose} size="sm" variant="outline">
            <Text className="text-foreground">Tutup</Text>
          </Button>
        </View>
      ) : null}

      <View className="flex-row flex-wrap items-center gap-2">
        {filters.map((option) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: filter === option.value }}
            className={`flex-row items-center gap-2 rounded-full border px-4 py-2 active:opacity-80 ${
              filter === option.value
                ? 'border-primary bg-primary'
                : 'border-border bg-card'
            }`}
            key={option.value}
            onPress={() => setFilter(option.value)}>
            <Text
              className={`text-sm font-medium ${
                filter === option.value ? 'text-primary-foreground' : 'text-foreground'
              }`}>
              {option.label}
            </Text>
            <Text
              className={`text-xs font-medium ${
                filter === option.value ? 'text-primary-foreground/70' : 'text-muted-foreground'
              }`}>
              {filterCounts[option.value]}
            </Text>
          </Pressable>
        ))}
        <View className="flex-1" />
        <Button
          accessibilityLabel="Tambah tugas"
          onPress={() => {
            setEditingTask(undefined);
            setIsFormOpen(true);
          }}
          size="sm">
          <Text className="text-primary-foreground">Tambah</Text>
        </Button>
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
        <View className="items-center gap-3 py-10">
          <ActivityIndicator />
          <Text className="text-sm text-muted-foreground">Memuat tugas...</Text>
        </View>
      ) : error && tasks.length === 0 ? null : visibleTasks.length > 0 ? (
        <View className="gap-3">
          {visibleTasks.map((task) => {
            const isBusy = busyTaskId === task.id;
            return (
              <Card className="gap-3 px-4 py-4" key={task.id}>
                <View className="flex-row items-start justify-between gap-3">
                  <Text className="flex-1 text-base font-semibold leading-6 text-foreground">
                    {task.title}
                  </Text>
                  <Badge
                    label={priorityLabels[task.priority]}
                    tone={task.priority === 'high' ? 'danger' : 'outline'}
                  />
                </View>
                {task.description ? (
                  <Text className="text-sm leading-5 text-muted-foreground">
                    {task.description}
                  </Text>
                ) : null}
                <View className="flex-row flex-wrap gap-2">
                  <Badge
                    label={statusLabels[task.status]}
                    tone={task.status === 'done' ? 'solid' : 'subtle'}
                  />
                  <Badge
                    label={
                      task.dueDate
                        ? task.status !== 'done' && task.dueDate < todayKey
                          ? `Terlambat · ${formatPlannerDate(task.dueDate)}`
                          : formatPlannerDate(task.dueDate)
                        : 'Tanpa tenggat'
                    }
                    tone={
                      task.status !== 'done' && task.dueDate && task.dueDate < todayKey
                        ? 'danger'
                        : 'outline'
                    }
                  />
                  {task.reminderTime ? (
                    <Badge label={`Pengingat harian · ${task.reminderTime}`} tone="outline" />
                  ) : null}
                </View>
                <View className="flex-row flex-wrap justify-end gap-2">
                  <Button
                    disabled={isBusy}
                    onPress={() => void updateStatus(task)}
                    size="sm">
                    <Text className="text-primary-foreground">
                      {task.status === 'todo'
                        ? 'Mulai'
                        : task.status === 'in_progress'
                          ? 'Tandai selesai'
                          : 'Buka kembali'}
                    </Text>
                  </Button>
                  <Button
                    disabled={isBusy}
                    onPress={() => {
                      setEditingTask(task);
                      setIsFormOpen(true);
                    }}
                    size="sm"
                    variant="outline">
                    <Text className="text-foreground">Edit</Text>
                  </Button>
                  <Button
                    disabled={isBusy}
                    onPress={() => confirmDelete(task)}
                    size="sm"
                    variant="ghost">
                    <Text className="text-destructive">Hapus</Text>
                  </Button>
                </View>
              </Card>
            );
          })}
        </View>
      ) : (
        <Card variant="subtle" className="gap-1 px-4 py-4">
          <Text className="text-base font-semibold text-foreground">
            {filter === 'done'
              ? 'Belum ada tugas selesai'
              : filter === 'active'
                ? 'Tidak ada tugas aktif'
                : 'Belum ada tugas'}
          </Text>
          <Text className="text-sm leading-5 text-muted-foreground">
            {filter === 'all'
              ? 'Tambahkan tugas pertama agar rencanamu mudah dilihat.'
              : 'Tugas dengan filter ini akan muncul di sini.'}
          </Text>
        </Card>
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
          contentContainerClassName="mx-auto w-full max-w-[680px] gap-5 px-5 pb-8 pt-5"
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

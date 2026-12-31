import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { RecurringForm } from '@/components/finance/recurring-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { IconButton } from '@/components/ui/icon-button';
import { EmptyState } from '@/components/ui/empty-state';
import { SectionHeader } from '@/components/ui/section-header';
import { formatIDR, getLocalDateKey } from '@/features/finance/format';
import {
  deleteRecurringSchedule,
  loadRecurringSchedules,
  resolveRecurringOccurrence,
  saveRecurringSchedule,
} from '@/features/finance/recurring-service';
import type {
  FinanceCategory,
  FinanceRecurringFrequency,
  FinanceRecurringSchedule,
  FinanceRecurringScheduleDraft,
  FinanceWallet,
} from '@/features/finance/types';

import { Text } from '@/components/ui/text';
import { Skeleton } from '@/components/ui/skeleton';
type RecurringSectionProps = {
  categories: FinanceCategory[];
  wallets: FinanceWallet[];
  defaultWalletId: string;
  onTransactionCreated: () => void;
};

const FREQUENCY_LABELS: Record<FinanceRecurringFrequency, string> = {
  weekly: 'Mingguan',
  monthly: 'Bulanan',
  yearly: 'Tahunan',
};

function formatDateKey(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day, 12));
}

const tabular = { fontVariant: ['tabular-nums'] } as const;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Jadwal transaksi gagal dimuat. Coba lagi.';
}

function RecurringCard({
  schedule,
  today,
  categoryName,
  walletName,
  isBusy,
  onCreateOccurrence,
  onSkipOccurrence,
  onEdit,
  onDelete,
}: {
  schedule: FinanceRecurringSchedule;
  today: string;
  categoryName: string;
  walletName: string;
  isBusy: boolean;
  onCreateOccurrence: () => void;
  onSkipOccurrence: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isDue =
    schedule.isActive &&
    schedule.nextOccurrence !== null &&
    schedule.nextOccurrence <= today;
  const isOverdue = isDue && schedule.nextOccurrence !== today;
  const title = schedule.description || categoryName;
  const isIncome = schedule.type === 'income';

  return (
    <View className="gap-3 px-4 py-4">
      <View className="flex-row items-start gap-2">
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="text-[15px] font-semibold text-foreground" numberOfLines={1}>
            {title}
          </Text>
          <Text className="text-xs text-muted-foreground">
            {isIncome ? 'Pemasukan' : 'Pengeluaran'} · {categoryName}
          </Text>
        </View>
        <Text
          className={`text-[15px] font-semibold ${
            isIncome ? 'text-success' : 'text-foreground'
          }`}
          style={tabular}>
          {formatIDR(schedule.amount)}
        </Text>
      </View>

      <View className="gap-1">
        <Text className="text-sm text-foreground">
          {FREQUENCY_LABELS[schedule.frequency]}
          {schedule.nextOccurrence
            ? ` · Berikutnya ${formatDateKey(schedule.nextOccurrence)}`
            : ' · Jadwal selesai'}
        </Text>
        <Text className="text-xs text-muted-foreground">Dompet: {walletName}</Text>
        {schedule.endDate ? (
          <Text className="text-xs text-muted-foreground">
            Berakhir {formatDateKey(schedule.endDate)}
          </Text>
        ) : null}
        {isDue ? (
          <Text
            className={`text-xs font-medium ${
              isOverdue ? 'text-destructive' : 'text-primary'
            }`}>
            {isOverdue ? 'Kejadian terlewat menunggu keputusanmu.' : 'Jatuh tempo hari ini.'}
          </Text>
        ) : null}
      </View>

      {isDue ? (
        <View className="flex-row flex-wrap justify-end gap-2">
          <Button
            disabled={isBusy}
            onPress={onSkipOccurrence}
            size="sm"
            variant="ghost">
            <Text className="text-foreground">{isBusy ? 'Memproses...' : 'Lewati'}</Text>
          </Button>
          <Button
            disabled={isBusy}
            onPress={onCreateOccurrence}
            size="sm">
            <Text className="text-primary-foreground">
              {isBusy ? 'Memproses...' : 'Catat transaksi'}
            </Text>
          </Button>
        </View>
      ) : null}

      <View className="flex-row justify-end">
        <IconButton
          disabled={isBusy}
          label={`Edit jadwal ${title}`}
          name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
          onPress={onEdit}
          tone="muted"
        />
        <IconButton
          disabled={isBusy}
          label={`Hapus jadwal ${title}`}
          name={{ ios: 'trash', android: 'delete', web: 'delete' }}
          onPress={onDelete}
          tone="destructive"
        />
      </View>
    </View>
  );
}

export function RecurringSection({
  categories,
  wallets,
  defaultWalletId,
  onTransactionCreated,
}: RecurringSectionProps) {
  const [schedules, setSchedules] = useState<FinanceRecurringSchedule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editingSchedule, setEditingSchedule] = useState<FinanceRecurringSchedule>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [busyScheduleId, setBusyScheduleId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    void loadRecurringSchedules()
      .then((loadedSchedules) => {
        if (isMounted) {
          setSchedules(loadedSchedules);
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

  async function saveSchedule(
    draft: FinanceRecurringScheduleDraft,
    scheduleId?: string
  ) {
    await saveRecurringSchedule(draft, categories, scheduleId);
    setIsFormOpen(false);
    setEditingSchedule(undefined);
    setNotice(
      scheduleId ? 'Detail transaksi berulang berhasil diperbarui.' : 'Jadwal berulang berhasil disimpan.'
    );
    refresh();
  }

  async function removeSchedule(schedule: FinanceRecurringSchedule) {
    setBusyScheduleId(schedule.id);
    setError(null);
    try {
      await deleteRecurringSchedule(schedule.id);
      setNotice('Jadwal berhasil dihapus. Transaksi yang sudah dicatat tetap tersimpan.');
      refresh();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setBusyScheduleId(null);
    }
  }

  async function resolveOccurrence(
    schedule: FinanceRecurringSchedule,
    action: 'create' | 'skip'
  ) {
    if (!schedule.nextOccurrence) {
      setError('Jadwal ini tidak memiliki kejadian yang menunggu.');
      return;
    }
    setBusyScheduleId(schedule.id);
    setError(null);
    try {
      const result = await resolveRecurringOccurrence(
        schedule.id,
        schedule.nextOccurrence,
        action
      );
      setNotice(
        result.occurrenceStatus === 'created'
          ? 'Transaksi berulang berhasil dicatat.'
          : 'Kejadian jadwal berhasil dilewati.'
      );
      if (result.occurrenceStatus === 'created') {
        onTransactionCreated();
      }
      refresh();
    } catch (resolveError) {
      setError(getErrorMessage(resolveError));
    } finally {
      setBusyScheduleId(null);
    }
  }

  function confirmDelete(schedule: FinanceRecurringSchedule) {
    const message = 'Transaksi yang sudah dicatat dari jadwal ini tidak ikut dihapus.';
    const deleteAction = () => void removeSchedule(schedule);

    if (Platform.OS === 'web') {
      if (globalThis.confirm(`Hapus jadwal "${schedule.description || 'transaksi berulang'}"?\n\n${message}`)) {
        deleteAction();
      }
      return;
    }

    Alert.alert('Hapus jadwal berulang?', message, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: deleteAction },
    ]);
  }

  function confirmSkip(schedule: FinanceRecurringSchedule) {
    const message = 'Kejadian ini tidak akan membuat transaksi dan tidak dapat dipulihkan.';
    const skipAction = () => void resolveOccurrence(schedule, 'skip');

    if (Platform.OS === 'web') {
      if (globalThis.confirm(`Lewati kejadian ${schedule.nextOccurrence}?\n\n${message}`)) {
        skipAction();
      }
      return;
    }

    Alert.alert('Lewati kejadian?', message, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Lewati', style: 'destructive', onPress: skipAction },
    ]);
  }

  const today = getLocalDateKey(new Date());
  const sortedSchedules = [...schedules].sort(
    (left, right) =>
      (left.nextOccurrence ?? '9999-12-31').localeCompare(
        right.nextOccurrence ?? '9999-12-31'
      )
  );

  return (
    <View className="gap-3">
      <SectionHeader
        description="Kejadian jatuh tempo menunggu konfirmasi; tidak ada transaksi yang dibuat otomatis."
        right={
          <IconButton
            label="Tambah jadwal transaksi berulang"
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            onPress={() => {
              setNotice(null);
              setEditingSchedule(undefined);
              setIsFormOpen(true);
            }}
            variant="solid"
          />
        }
        title="Transaksi berulang"
      />

      {notice ? <Notice message={notice} /> : null}

      {error ? (
        <Card className="gap-3">
          <CardHeader>
            <CardTitle className="text-base">Jadwal belum dapat dimuat</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onPress={refresh} variant="outline">
              <Text className="text-foreground">Coba lagi</Text>
            </Button>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <Card variant="subtle" className="gap-3 px-4 py-4">
          {[0, 1].map((row) => (
            <View className="flex-row items-center gap-3" key={row}>
              <Skeleton height={36} width={36} />
              <View className="flex-1 gap-1.5">
                <Skeleton width={row === 0 ? '55%' : '42%'} />
                <Skeleton height={10} width="30%" />
              </View>
            </View>
          ))}
        </Card>
      ) : sortedSchedules.length === 0 ? (
        <EmptyState
          description="Buat jadwal mingguan, bulanan, atau tahunan. Kamu tetap memilih setiap transaksi sebelum dicatat."
          icon={{ ios: 'clock.arrow.circlepath', android: 'autorenew', web: 'autorenew' }}
          title="Belum ada jadwal"
        />
      ) : (
        <Card className="gap-0 overflow-hidden px-0 py-0">
          {sortedSchedules.map((schedule, index) => {
            const categoryName = schedule.categoryId
              ? categories.find((category) => category.id === schedule.categoryId)?.name ??
                'Kategori tidak tersedia'
              : 'Tanpa kategori';
            return (
              <View className={index > 0 ? 'border-t border-border' : ''} key={schedule.id}>
                <RecurringCard
                  categoryName={categoryName}
                  isBusy={busyScheduleId === schedule.id}
                  onCreateOccurrence={() => void resolveOccurrence(schedule, 'create')}
                  onDelete={() => confirmDelete(schedule)}
                  onEdit={() => {
                    setNotice(null);
                    setEditingSchedule(schedule);
                    setIsFormOpen(true);
                  }}
                  onSkipOccurrence={() => confirmSkip(schedule)}
                  schedule={schedule}
                  today={today}
                  walletName={
                    wallets.find((wallet) => wallet.id === schedule.walletId)?.name ??
                    'Dompet tidak tersedia'
                  }
                />
              </View>
            );
          })}
        </Card>
      )}

      {isFormOpen ? (
        <RecurringForm
          categories={categories}
          defaultWalletId={defaultWalletId}
          key={editingSchedule?.id ?? 'new-recurring-schedule'}
          onClose={() => {
            setIsFormOpen(false);
            setEditingSchedule(undefined);
          }}
          onSave={saveSchedule}
          schedule={editingSchedule}
          wallets={wallets}
        />
      ) : null}
    </View>
  );
}

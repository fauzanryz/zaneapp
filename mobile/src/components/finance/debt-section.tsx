import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Text, View } from 'react-native';

import { DebtForm } from '@/components/finance/debt-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { SectionHeader } from '@/components/ui/section-header';
import { isDebtOverdue, summarizeDebts } from '@/features/finance/debt-domain';
import {
  deleteFinanceDebt,
  loadFinanceDebts,
  saveFinanceDebt,
  setFinanceDebtSettled,
} from '@/features/finance/debt-service';
import { formatIDR, getLocalDateKey } from '@/features/finance/format';
import type { FinanceDebt, FinanceDebtDraft } from '@/features/finance/types';

function formatDateKey(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day, 12));
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Catatan utang gagal dimuat. Coba lagi.';
}

const tabular = { fontVariant: ['tabular-nums'] } as const;

export function DebtSection() {
  const [debts, setDebts] = useState<FinanceDebt[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editingDebt, setEditingDebt] = useState<FinanceDebt>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    void loadFinanceDebts()
      .then((loaded) => {
        if (isMounted) {
          setDebts(loaded);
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

  const today = getLocalDateKey(new Date());
  const summary = useMemo(() => summarizeDebts(debts, today), [debts, today]);

  async function saveDebt(draft: FinanceDebtDraft, debtId?: string) {
    await saveFinanceDebt(draft, debtId);
    setIsFormOpen(false);
    setEditingDebt(undefined);
    setNotice(debtId ? 'Catatan utang berhasil diperbarui.' : 'Catatan utang berhasil disimpan.');
    refresh();
  }

  async function toggleSettled(debt: FinanceDebt) {
    setBusyId(debt.id);
    setError(null);
    try {
      await setFinanceDebtSettled(debt.id, !debt.isSettled);
      setNotice(
        debt.isSettled
          ? 'Utang dibuka kembali sebagai belum lunas.'
          : 'Ditandai lunas. Saldo dompet tidak berubah.'
      );
      refresh();
    } catch (settleError) {
      setError(getErrorMessage(settleError));
    } finally {
      setBusyId(null);
    }
  }

  async function removeDebt(debt: FinanceDebt) {
    setBusyId(debt.id);
    setError(null);
    try {
      await deleteFinanceDebt(debt.id);
      setNotice('Catatan utang berhasil dihapus.');
      refresh();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setBusyId(null);
    }
  }

  function confirmDelete(debt: FinanceDebt) {
    const message = 'Catatan ini dihapus permanen. Saldo dompet dan transaksi tidak terpengaruh.';
    const action = () => void removeDebt(debt);
    if (Platform.OS === 'web') {
      if (globalThis.confirm('Hapus catatan utang?\n\n' + message)) {
        action();
      }
      return;
    }
    Alert.alert('Hapus catatan utang?', message, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: action },
    ]);
  }

  return (
    <View className="gap-3">
      <SectionHeader
        description="Catatan manual utang dan piutang. Tidak mengubah saldo dompet."
        right={
          <Button
            accessibilityLabel="Tambah catatan utang"
            onPress={() => {
              setNotice(null);
              setEditingDebt(undefined);
              setIsFormOpen(true);
            }}
            size="sm">
            <Text className="text-primary-foreground">Tambah</Text>
          </Button>
        }
        title="Utang & piutang"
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
          <Text className="text-xs text-muted-foreground">Memuat catatan utang...</Text>
        </View>
      ) : (
        <>
          <Card variant="subtle" className="gap-0 px-0 py-0">
            <View className="flex-row">
              <View className="flex-1 gap-1 px-4 py-4">
                <Text className="text-xs text-muted-foreground">Belum dibayar</Text>
                <Text className="text-lg font-semibold text-destructive" style={tabular}>
                  {formatIDR(summary.payableTotal)}
                </Text>
              </View>
              <View className="w-px bg-border" />
              <View className="flex-1 gap-1 px-4 py-4">
                <Text className="text-xs text-muted-foreground">Belum diterima</Text>
                <Text className="text-lg font-semibold text-success" style={tabular}>
                  {formatIDR(summary.receivableTotal)}
                </Text>
              </View>
            </View>
            {summary.overdueCount > 0 ? (
              <View className="border-t border-border px-4 py-3">
                <Text className="text-xs text-destructive">
                  {summary.overdueCount} catatan lewat jatuh tempo
                </Text>
              </View>
            ) : null}
          </Card>

          {debts.length === 0 ? (
            <Card variant="subtle" className="px-4 py-4">
              <Text className="text-sm leading-5 text-muted-foreground">
                Belum ada catatan. Tambahkan utang atau piutang agar mudah diingat.
              </Text>
            </Card>
          ) : (
            debts.map((debt) => {
              const isBusy = busyId === debt.id;
              const isOverdue = isDebtOverdue(debt, today);
              const label = debt.direction === 'payable' ? 'Utang' : 'Piutang';
              return (
                <Card className="gap-3 px-4 py-4" key={debt.id}>
                  <View className="flex-row items-start justify-between gap-3">
                    <View className="min-w-0 flex-1 gap-1">
                      <Text className="text-base font-semibold text-foreground" numberOfLines={1}>
                        {debt.counterparty}
                      </Text>
                      <Text className="text-xs text-muted-foreground">
                        {label}
                        {debt.dueDate ? ` · Jatuh tempo ${formatDateKey(debt.dueDate)}` : ''}
                      </Text>
                    </View>
                    <Text
                      className={
                        'text-base font-semibold ' +
                        (debt.isSettled
                          ? 'text-muted-foreground'
                          : debt.direction === 'payable'
                            ? 'text-destructive'
                            : 'text-success')
                      }
                      style={tabular}>
                      {formatIDR(debt.amount)}
                    </Text>
                  </View>

                  {debt.note ? (
                    <Text className="text-sm leading-5 text-muted-foreground">{debt.note}</Text>
                  ) : null}

                  <View className="flex-row flex-wrap gap-2">
                    <Badge
                      label={debt.isSettled ? 'Lunas' : isOverdue ? 'Lewat jatuh tempo' : 'Belum lunas'}
                      tone={debt.isSettled ? 'positive' : isOverdue ? 'danger' : 'outline'}
                    />
                  </View>

                  <View className="flex-row flex-wrap justify-end gap-2">
                    <Button
                      disabled={isBusy}
                      onPress={() => void toggleSettled(debt)}
                      size="sm">
                      <Text className="text-primary-foreground">
                        {debt.isSettled ? 'Buka lagi' : 'Tandai lunas'}
                      </Text>
                    </Button>
                    <Button
                      disabled={isBusy}
                      onPress={() => {
                        setNotice(null);
                        setEditingDebt(debt);
                        setIsFormOpen(true);
                      }}
                      size="sm"
                      variant="outline">
                      <Text className="text-foreground">Edit</Text>
                    </Button>
                    <Button
                      disabled={isBusy}
                      onPress={() => confirmDelete(debt)}
                      size="sm"
                      variant="ghost">
                      <Text className="text-destructive">Hapus</Text>
                    </Button>
                  </View>
                </Card>
              );
            })
          )}
        </>
      )}

      {isFormOpen ? (
        <DebtForm
          debt={editingDebt}
          onClose={() => {
            setIsFormOpen(false);
            setEditingDebt(undefined);
          }}
          onSave={saveDebt}
        />
      ) : null}
    </View>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, View } from 'react-native';
import { SymbolView } from '@/components/ui/icon';

import { DebtForm } from '@/components/finance/debt-form';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { IconButton } from '@/components/ui/icon-button';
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

import { Text } from '@/components/ui/text';
import { Skeleton } from '@/components/ui/skeleton';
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
          <IconButton
            label="Tambah catatan utang"
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            onPress={() => {
              setNotice(null);
              setEditingDebt(undefined);
              setIsFormOpen(true);
            }}
            variant="solid"
          />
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
            <EmptyState
              description="Tambahkan utang atau piutang agar mudah diingat."
              icon={{ ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' }}
              title="Belum ada catatan"
            />
          ) : (
            <Card className="gap-0 overflow-hidden px-0 py-0">
              {debts.map((debt, index) => {
                const isBusy = busyId === debt.id;
                const isOverdue = isDebtOverdue(debt, today);
                const label = debt.direction === 'payable' ? 'Utang' : 'Piutang';
                const isPayable = debt.direction === 'payable';
                const meta = [
                  label,
                  debt.dueDate ? `Jatuh tempo ${formatDateKey(debt.dueDate)}` : null,
                  debt.isSettled ? 'Lunas' : isOverdue ? 'Lewat jatuh tempo' : null,
                ]
                  .filter(Boolean)
                  .join(' · ');
                return (
                  <View
                    className={`gap-2 px-4 py-3 ${index > 0 ? 'border-t border-border' : ''}`}
                    key={debt.id}>
                    <View className="flex-row items-center gap-3">
                      <Pressable
                        accessibilityLabel={debt.isSettled ? 'Tandai belum lunas' : 'Tandai lunas'}
                        accessibilityRole="button"
                        disabled={isBusy}
                        hitSlop={6}
                        onPress={() => void toggleSettled(debt)}>
                        {isBusy ? (
                          <ActivityIndicator size="small" color="#0F2F52" />
                        ) : (
                          <SymbolView
                            name={
                              debt.isSettled
                                ? {
                                    ios: 'checkmark.circle.fill',
                                    android: 'check_circle',
                                    web: 'check_circle',
                                  }
                                : {
                                    ios: 'circle',
                                    android: 'radio_button_unchecked',
                                    web: 'radio_button_unchecked',
                                  }
                            }
                            size={22}
                            tintColor={debt.isSettled ? '#0F2F52' : '#1F2933'}
                          />
                        )}
                      </Pressable>
                      <View className="min-w-0 flex-1 gap-0.5">
                        <Text
                          className={`text-[15px] font-medium ${
                            debt.isSettled ? 'text-muted-foreground' : 'text-foreground'
                          }`}
                          numberOfLines={1}>
                          {debt.counterparty}
                        </Text>
                        <Text
                          className={`text-xs ${
                            isOverdue && !debt.isSettled
                              ? 'text-destructive'
                              : 'text-muted-foreground'
                          }`}
                          numberOfLines={1}>
                          {meta}
                        </Text>
                      </View>
                      <Text
                        className={
                          'text-[15px] font-semibold ' +
                          (debt.isSettled
                            ? 'text-muted-foreground'
                            : isPayable
                              ? 'text-destructive'
                              : 'text-foreground')
                        }
                        style={tabular}>
                        {formatIDR(debt.amount)}
                      </Text>
                    </View>
                    {debt.note ? (
                      <Text className="pl-9 text-xs leading-4 text-muted-foreground">
                        {debt.note}
                      </Text>
                    ) : null}
                    <View className="flex-row justify-end">
                      <IconButton
                        disabled={isBusy}
                        label={`Edit catatan ${debt.counterparty}`}
                        name={{ ios: 'pencil', android: 'edit', web: 'edit' }}
                        onPress={() => {
                          setNotice(null);
                          setEditingDebt(debt);
                          setIsFormOpen(true);
                        }}
                        tone="muted"
                      />
                      <IconButton
                        disabled={isBusy}
                        label={`Hapus catatan ${debt.counterparty}`}
                        name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                        onPress={() => confirmDelete(debt)}
                        tone="destructive"
                      />
                    </View>
                  </View>
                );
              })}
            </Card>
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

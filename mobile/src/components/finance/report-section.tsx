import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SectionHeader } from '@/components/ui/section-header';
import { formatIDR } from '@/features/finance/format';
import { calculateFinanceReport } from '@/features/finance/report-service';
import type {
  FinanceCategory,
  FinanceTransaction,
} from '@/features/finance/types';

type ReportSectionProps = {
  categories: FinanceCategory[];
  transactions: FinanceTransaction[];
};

function getMonthTitle(date: Date) {
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function getBarHeight(value: number, max: number) {
  return value > 0 && max > 0 ? Math.max(4, (value / max) * 100) : 0;
}

export function ReportSection({ categories, transactions }: ReportSectionProps) {
  const [selectedMonth, setSelectedMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const report = useMemo(
    () => calculateFinanceReport(selectedMonth, transactions, categories),
    [categories, selectedMonth, transactions]
  );
  const currentMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const canGoForward = selectedMonth < currentMonth;
  const maxTrendValue = Math.max(
    0,
    ...report.trend.flatMap((month) => [month.income, month.expense])
  );
  const maxCategoryValue = Math.max(0, ...report.categories.map((category) => category.amount));

  function moveMonth(offset: number) {
    setSelectedMonth(
      (month) => new Date(month.getFullYear(), month.getMonth() + offset, 1)
    );
  }

  return (
    <View className="gap-3">
      <SectionHeader
        description="Pemasukan dan pengeluaran berdasarkan tanggal lokal transaksi."
        title="Laporan & grafik"
      />

      <View className="flex-row items-center justify-between gap-2">
        <Pressable
          accessibilityLabel="Lihat bulan sebelumnya"
          accessibilityRole="button"
          className="rounded-full border border-border bg-card px-4 py-2 active:bg-secondary"
          onPress={() => moveMonth(-1)}>
          <Text className="text-xs font-medium text-foreground">Sebelumnya</Text>
        </Pressable>
        <Text accessibilityRole="header" className="text-sm font-semibold capitalize text-foreground">
          {getMonthTitle(selectedMonth)}
        </Text>
        <Pressable
          accessibilityLabel="Lihat bulan berikutnya"
          accessibilityRole="button"
          accessibilityState={{ disabled: !canGoForward }}
          className={`rounded-lg border border-border px-3 py-2 ${
            canGoForward ? 'bg-card' : 'bg-muted opacity-50'
          }`}
          disabled={!canGoForward}
          onPress={() => moveMonth(1)}>
          <Text className="text-xs font-medium text-foreground">Berikutnya</Text>
        </Pressable>
      </View>

      <View className="flex-row gap-3">
        <Card className="min-w-0 flex-1 gap-2 border-0 bg-card py-4">
          <CardHeader className="px-4">
            <CardDescription>Pemasukan</CardDescription>
          </CardHeader>
          <CardContent className="px-4">
            <Text className="text-base font-semibold text-card-foreground">
              {formatIDR(report.income)}
            </Text>
          </CardContent>
        </Card>
        <Card className="min-w-0 flex-1 gap-2 border-0 bg-card py-4">
          <CardHeader className="px-4">
            <CardDescription>Pengeluaran</CardDescription>
          </CardHeader>
          <CardContent className="px-4">
            <Text className="text-base font-semibold text-card-foreground">
              {formatIDR(report.expense)}
            </Text>
          </CardContent>
        </Card>
      </View>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tren 6 bulan</CardTitle>
          <CardDescription>Perbandingan pemasukan dan pengeluaran bulanan.</CardDescription>
        </CardHeader>
        <CardContent>
          <View className="mb-4 flex-row gap-4">
            <View className="flex-row items-center gap-2">
              <View className="h-3 w-3 rounded-sm bg-primary" />
              <Text className="text-xs text-muted-foreground">Pemasukan</Text>
            </View>
            <View className="flex-row items-center gap-2">
              <View className="h-3 w-3 rounded-sm bg-destructive" />
              <Text className="text-xs text-muted-foreground">Pengeluaran</Text>
            </View>
          </View>
          <View className="flex-row items-end gap-2">
            {report.trend.map((month) => (
              <View
                accessibilityLabel={`${month.label}: pemasukan ${formatIDR(month.income)}, pengeluaran ${formatIDR(month.expense)}`}
                className="min-w-0 flex-1 items-center gap-2"
                key={month.key}>
                <View className="h-28 w-full flex-row items-end justify-center gap-1">
                  <View
                    className="w-3 rounded-t bg-primary"
                    style={{ height: `${getBarHeight(month.income, maxTrendValue)}%` }}
                  />
                  <View
                    className="w-3 rounded-t bg-destructive"
                    style={{ height: `${getBarHeight(month.expense, maxTrendValue)}%` }}
                  />
                </View>
                <Text className="text-[10px] capitalize text-muted-foreground">{month.label}</Text>
              </View>
            ))}
          </View>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pengeluaran per kategori</CardTitle>
          <CardDescription>
            {report.expense > 0
              ? `Rincian pengeluaran ${getMonthTitle(selectedMonth)}.`
              : `Belum ada pengeluaran pada ${getMonthTitle(selectedMonth)}.`}
          </CardDescription>
        </CardHeader>
        {report.categories.length > 0 ? (
          <CardContent>
            <View className="gap-4">
              {report.categories.map((category) => (
                <View className="gap-2" key={category.id ?? 'uncategorized'}>
                  <View className="flex-row items-center justify-between gap-3">
                    <Text className="flex-1 text-sm text-foreground">{category.name}</Text>
                    <Text className="text-xs text-muted-foreground">
                      {category.percentage}% · {formatIDR(category.amount)}
                    </Text>
                  </View>
                  <View className="h-2 overflow-hidden rounded-full bg-muted">
                    <View
                      className="h-full bg-primary"
                      style={{
                        width: `${maxCategoryValue > 0 ? (category.amount / maxCategoryValue) * 100 : 0}%`,
                      }}
                    />
                  </View>
                </View>
              ))}
            </View>
          </CardContent>
        ) : null}
      </Card>
    </View>
  );
}

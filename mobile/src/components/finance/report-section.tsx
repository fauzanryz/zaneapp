import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { IconButton } from '@/components/ui/icon-button';
import { SectionHeader } from '@/components/ui/section-header';
import { formatIDR, formatIDRCompact } from '@/features/finance/format';
import { calculateFinanceReport } from '@/features/finance/report-service';
import type {
  FinanceCategory,
  FinanceTransaction,
} from '@/features/finance/types';

import { Text } from '@/components/ui/text';

const tabular = { fontVariant: ['tabular-nums'] } as const;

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
  const avgMonthlyExpense =
    report.trend.length > 0
      ? Math.round(
          report.trend.reduce((sum, month) => sum + month.expense, 0) / report.trend.length
        )
      : 0;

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
        <IconButton
          label="Lihat bulan sebelumnya"
          name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
          onPress={() => moveMonth(-1)}
          variant="outline"
        />
        <Text accessibilityRole="header" className="text-[15px] font-semibold capitalize text-foreground">
          {getMonthTitle(selectedMonth)}
        </Text>
        <IconButton
          disabled={!canGoForward}
          label="Lihat bulan berikutnya"
          name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
          onPress={() => moveMonth(1)}
          variant="outline"
        />
      </View>

      <View className="flex-row gap-2">
        {[
          { key: 'this', label: 'Bulan ini', offset: 0 },
          { key: 'last', label: 'Bulan lalu', offset: -1 },
        ].map((option) => {
          const target = new Date(
            currentMonth.getFullYear(),
            currentMonth.getMonth() + option.offset,
            1
          );
          const isActive = selectedMonth.getTime() === target.getTime();
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              className={`h-8 items-center justify-center rounded-full border px-3.5 active:scale-[0.97] ${
                isActive ? 'border-primary bg-accent' : 'border-border bg-card'
              }`}
              key={option.key}
              onPress={() => setSelectedMonth(target)}>
              <Text
                className={`text-[12px] ${
                  isActive ? 'font-semibold text-primary' : 'font-medium text-muted-foreground'
                }`}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Card className="gap-0 overflow-hidden px-0 py-0">
        <View className="flex-row">
          <View className="flex-1 gap-0.5 px-4 py-4">
            <Text className="text-xs text-muted-foreground">Pemasukan</Text>
            <Text className="text-[17px] font-semibold text-foreground" style={tabular}>
              {formatIDR(report.income)}
            </Text>
          </View>
          <View className="w-px bg-border" />
          <View className="flex-1 gap-0.5 px-4 py-4">
            <Text className="text-xs text-muted-foreground">Pengeluaran</Text>
            <Text className="text-[17px] font-semibold text-foreground" style={tabular}>
              {formatIDR(report.expense)}
            </Text>
          </View>
        </View>
      </Card>

      <Card className="gap-3 px-4 py-4">
        <View className="gap-0.5">
          <Text className="text-[15px] font-semibold text-foreground">Tren 6 bulan</Text>
          <Text className="text-xs text-muted-foreground">
            Perbandingan pemasukan dan pengeluaran bulanan.
          </Text>
        </View>
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-full bg-primary" />
            <Text className="text-xs text-muted-foreground">Pemasukan</Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-full bg-destructive" />
            <Text className="text-xs text-muted-foreground">Pengeluaran</Text>
          </View>
          {avgMonthlyExpense > 0 ? (
            <View className="min-w-0 flex-row items-center gap-1.5">
              <View className="h-px w-3 bg-muted-foreground" />
              <Text
                className="text-[11px] text-muted-foreground"
                numberOfLines={1}>
                Rata-rata {formatIDRCompact(avgMonthlyExpense)}
              </Text>
            </View>
          ) : null}
        </View>
        <View className="flex-row items-end gap-2">
          {report.trend.map((month, index) => {
            const isLatest = index === report.trend.length - 1;
            return (
              <View
                accessibilityLabel={`${month.label}: pemasukan ${formatIDR(month.income)}, pengeluaran ${formatIDR(month.expense)}`}
                className="min-w-0 flex-1 items-center gap-2"
                key={month.key}>
                <View className="relative h-28 w-full flex-row items-end justify-center gap-1">
                  <View className="absolute inset-x-0 top-0 h-px bg-border" />
                  <View className="absolute inset-x-0 top-[55%] h-px bg-border/60" />
                  {maxTrendValue > 0 && avgMonthlyExpense > 0 ? (
                    <View
                      className="absolute inset-x-0 h-px bg-muted-foreground"
                      style={{ bottom: `${(avgMonthlyExpense / maxTrendValue) * 100}%` }}
                    />
                  ) : null}
                  <View
                    className="w-2.5 rounded-t-md rounded-b-sm bg-primary"
                    style={{ height: `${getBarHeight(month.income, maxTrendValue)}%` }}
                  />
                  <View
                    className="w-2.5 rounded-t-md rounded-b-sm bg-destructive"
                    style={{ height: `${getBarHeight(month.expense, maxTrendValue)}%` }}
                  />
                </View>
                <Text
                  className={`text-[10px] capitalize ${
                    isLatest ? 'font-semibold text-foreground' : 'text-muted-foreground'
                  }`}>
                  {month.label}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>

      <Card className="gap-3 px-4 py-4">
        <View className="gap-0.5">
          <Text className="text-[15px] font-semibold text-foreground">Pengeluaran per kategori</Text>
          <Text className="text-xs text-muted-foreground">
            {report.expense > 0
              ? `Rincian pengeluaran ${getMonthTitle(selectedMonth)}.`
              : `Belum ada pengeluaran pada ${getMonthTitle(selectedMonth)}.`}
          </Text>
        </View>
        {report.categories.length > 0 ? (
          <View className="gap-3.5">
            {report.categories.map((category) => (
              <View className="gap-1.5" key={category.id ?? 'uncategorized'}>
                <View className="flex-row items-center justify-between gap-3">
                  <Text className="flex-1 text-sm text-foreground" numberOfLines={1}>
                    {category.name}
                  </Text>
                  <Text className="text-xs text-muted-foreground" style={tabular}>
                    {category.percentage}% · {formatIDR(category.amount)}
                  </Text>
                </View>
                <View className="h-1.5 overflow-hidden rounded-full bg-secondary">
                  <View
                    className="h-full rounded-full bg-highlight"
                    style={{
                      width: `${maxCategoryValue > 0 ? (category.amount / maxCategoryValue) * 100 : 0}%`,
                    }}
                  />
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </Card>
    </View>
  );
}

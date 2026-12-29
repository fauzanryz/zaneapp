import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Card } from '@/components/ui/card';
import { IconButton } from '@/components/ui/icon-button';
import { SectionHeader } from '@/components/ui/section-header';
import { formatIDR } from '@/features/finance/format';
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
        <View className="flex-row items-center gap-4">
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-full bg-primary" />
            <Text className="text-xs text-muted-foreground">Pemasukan</Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-full bg-destructive" />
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
                  className="w-2 rounded-full bg-primary"
                  style={{ height: `${getBarHeight(month.income, maxTrendValue)}%` }}
                />
                <View
                  className="w-2 rounded-full bg-destructive"
                  style={{ height: `${getBarHeight(month.expense, maxTrendValue)}%` }}
                />
              </View>
              <Text className="text-[10px] capitalize text-muted-foreground">{month.label}</Text>
            </View>
          ))}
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

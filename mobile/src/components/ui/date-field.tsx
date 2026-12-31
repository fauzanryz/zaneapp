import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { SymbolView } from '@/components/ui/icon';

import { Text } from '@/components/ui/text';

type DateFieldProps = {
  value: string;
  onChange: (value: string) => void;
  accessibilityLabel: string;
  allowClear?: boolean;
  placeholder?: string;
  disabled?: boolean;
};

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function pad(value: number) {
  return String(value).padStart(2, '0');
}

function toYmd(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseYmd(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDisplay(value: string) {
  const date = parseYmd(value);
  if (!date) {
    return null;
  }
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function monthLabel(date: Date) {
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(date);
}

export function DateField({
  value,
  onChange,
  accessibilityLabel,
  allowClear = false,
  placeholder = 'Pilih tanggal',
  disabled = false,
}: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const selected = parseYmd(value);
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date((selected ?? new Date()).getFullYear(), (selected ?? new Date()).getMonth(), 1, 12)
  );
  const today = new Date();
  const todayYmd = toYmd(today);

  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = (new Date(year, month, 1, 12).getDay() + 6) % 7;
  const cells: (string | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => toYmd(new Date(year, month, index + 1, 12))),
  ];

  function openPicker() {
    if (disabled) {
      return;
    }
    setVisibleMonth(
      new Date((selected ?? new Date()).getFullYear(), (selected ?? new Date()).getMonth(), 1, 12)
    );
    setOpen(true);
  }

  function moveMonth(offset: number) {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1, 12));
  }

  function choose(next: string) {
    onChange(next);
    setOpen(false);
  }

  const display = formatDisplay(value);

  return (
    <>
      <Pressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        className={`h-[52px] w-full flex-row items-center justify-between rounded-2xl border px-4 active:opacity-80 ${
          open ? 'border-primary bg-card' : 'border-border bg-card'
        } ${disabled ? 'opacity-50' : ''}`}
        disabled={disabled}
        onPress={openPicker}>
        <Text className={`text-[15px] ${display ? 'text-foreground' : 'text-muted-foreground'}`}>
          {display ?? placeholder}
        </Text>
        <SymbolView
          name={{ ios: 'calendar', android: 'calendar_month', web: 'calendar_month' }}
          size={18}
          tintColor="#636E7B"
        />
      </Pressable>

      <Modal animationType="fade" onRequestClose={() => setOpen(false)} transparent visible={open}>
        <Pressable
          accessibilityLabel="Tutup pemilih tanggal"
          className="flex-1 items-center justify-center px-6"
          style={{ backgroundColor: 'rgba(10,15,26,0.4)' }}
          onPress={() => setOpen(false)}>
          <Pressable
            className="w-full max-w-[380px] gap-3 rounded-3xl border border-border bg-card p-5"
            onPress={() => undefined}>
            <View className="flex-row items-center justify-between">
              <Pressable
                accessibilityLabel="Bulan sebelumnya"
                accessibilityRole="button"
                className="h-10 w-10 items-center justify-center rounded-full active:bg-secondary"
                hitSlop={4}
                onPress={() => moveMonth(-1)}>
                <SymbolView
                  name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
                  size={18}
                  tintColor="#0F2F52"
                />
              </Pressable>
              <Text className="text-[15px] font-semibold capitalize text-foreground">
                {monthLabel(visibleMonth)}
              </Text>
              <Pressable
                accessibilityLabel="Bulan berikutnya"
                accessibilityRole="button"
                className="h-10 w-10 items-center justify-center rounded-full active:bg-secondary"
                hitSlop={4}
                onPress={() => moveMonth(1)}>
                <SymbolView
                  name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                  size={18}
                  tintColor="#0F2F52"
                />
              </Pressable>
            </View>

            <View className="flex-row">
              {WEEKDAYS.map((day) => (
                <Text
                  className="flex-1 text-center text-[12px] font-medium text-muted-foreground"
                  key={day}>
                  {day}
                </Text>
              ))}
            </View>

            <View className="flex-row flex-wrap">
              {cells.map((cell, index) => {
                if (!cell) {
                  return <View className="w-[14.28%] py-1" key={`empty-${index}`} />;
                }
                const isSelected = cell === value;
                const isToday = cell === todayYmd;
                return (
                  <View className="w-[14.28%] items-center py-1" key={cell}>
                    <Pressable
                      accessibilityLabel={cell}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      className={`h-10 w-10 items-center justify-center rounded-full ${
                        isSelected ? 'bg-brand' : isToday ? 'border border-brand' : ''
                      } active:scale-[0.97] active:opacity-75`}
                      onPress={() => choose(cell)}>
                      <Text
                        className={`text-[14px] ${
                          isSelected
                            ? 'font-semibold text-primary-foreground'
                            : 'text-foreground'
                        }`}>
                        {Number(cell.slice(-2))}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>

            <View className="flex-row justify-between border-t border-border pt-3">
              <Pressable
                accessibilityRole="button"
                className="rounded-lg px-3 py-2 active:bg-secondary"
                onPress={() => choose(todayYmd)}>
                <Text className="text-[13px] font-medium text-brand">Hari ini</Text>
              </Pressable>
              {allowClear ? (
                <Pressable
                  accessibilityRole="button"
                  className="rounded-lg px-3 py-2 active:bg-secondary"
                  onPress={() => choose('')}>
                  <Text className="text-[13px] font-medium text-destructive">Kosongkan</Text>
                </Pressable>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  className="rounded-lg px-3 py-2 active:bg-secondary"
                  onPress={() => setOpen(false)}>
                  <Text className="text-[13px] font-medium text-muted-foreground">Batal</Text>
                </Pressable>
              )}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

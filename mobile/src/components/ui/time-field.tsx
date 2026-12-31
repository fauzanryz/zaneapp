import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { SymbolView } from '@/components/ui/icon';

import { Text } from '@/components/ui/text';

type TimeFieldProps = {
  value: string;
  onChange: (value: string) => void;
  accessibilityLabel: string;
  allowClear?: boolean;
  placeholder?: string;
  disabled?: boolean;
};

const HOURS = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, '0'));
const MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

function splitTime(value: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }
  return { hour: match[1], minute: match[2] };
}

export function TimeField({
  value,
  onChange,
  accessibilityLabel,
  allowClear = false,
  placeholder = 'Pilih jam',
  disabled = false,
}: TimeFieldProps) {
  const [open, setOpen] = useState(false);
  const parsed = splitTime(value);
  const [hour, setHour] = useState(parsed?.hour ?? '09');
  const [minute, setMinute] = useState(parsed?.minute ?? '00');

  function openPicker() {
    if (disabled) {
      return;
    }
    const current = splitTime(value);
    setHour(current?.hour ?? '09');
    setMinute(current?.minute ?? '00');
    setOpen(true);
  }

  function save() {
    onChange(`${hour}:${minute}`);
    setOpen(false);
  }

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
        <Text className={`text-[15px] ${parsed ? 'text-foreground' : 'text-muted-foreground'}`}>
          {parsed ? value : placeholder}
        </Text>
        <SymbolView
          name={{ ios: 'clock', android: 'schedule', web: 'schedule' }}
          size={18}
          tintColor="#636E7B"
        />
      </Pressable>

      <Modal animationType="fade" onRequestClose={() => setOpen(false)} transparent visible={open}>
        <Pressable
          accessibilityLabel="Tutup pemilih jam"
          className="flex-1 items-center justify-center px-6"
          style={{ backgroundColor: 'rgba(10,15,26,0.4)' }}
          onPress={() => setOpen(false)}>
          <Pressable
            className="w-full max-w-[340px] gap-3 rounded-3xl border border-border bg-card p-5"
            onPress={() => undefined}>
            <Text className="text-center text-[15px] font-semibold text-foreground">
              {hour}:{minute}
            </Text>
            <View className="flex-row gap-3">
              <View className="flex-1 gap-1">
                <Text className="text-center text-[12px] font-medium text-muted-foreground">
                  Jam
                </Text>
                <ScrollView className="h-44" showsVerticalScrollIndicator={false}>
                  {HOURS.map((option) => {
                    const active = option === hour;
                    return (
                      <Pressable
                        accessibilityLabel={`Jam ${option}`}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        className={`h-10 items-center justify-center rounded-xl ${
                          active ? 'bg-brand' : 'active:bg-secondary'
                        }`}
                        key={option}
                        onPress={() => setHour(option)}>
                        <Text
                          className={`text-[15px] ${
                            active ? 'font-semibold text-primary-foreground' : 'text-foreground'
                          }`}>
                          {option}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
              <View className="flex-1 gap-1">
                <Text className="text-center text-[12px] font-medium text-muted-foreground">
                  Menit
                </Text>
                <ScrollView className="h-44" showsVerticalScrollIndicator={false}>
                  {MINUTES.map((option) => {
                    const active = option === minute;
                    return (
                      <Pressable
                        accessibilityLabel={`Menit ${option}`}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        className={`h-10 items-center justify-center rounded-xl ${
                          active ? 'bg-brand' : 'active:bg-secondary'
                        }`}
                        key={option}
                        onPress={() => setMinute(option)}>
                        <Text
                          className={`text-[15px] ${
                            active ? 'font-semibold text-primary-foreground' : 'text-foreground'
                          }`}>
                          {option}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            </View>
            <View className="flex-row items-center justify-between border-t border-border pt-3">
              {allowClear ? (
                <Pressable
                  accessibilityRole="button"
                  className="rounded-lg px-3 py-2 active:bg-secondary"
                  onPress={() => {
                    onChange('');
                    setOpen(false);
                  }}>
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
              <Pressable
                accessibilityRole="button"
                className="rounded-lg bg-brand px-4 py-2 active:opacity-80"
                onPress={save}>
                <Text className="text-[13px] font-semibold text-primary-foreground">Pilih</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

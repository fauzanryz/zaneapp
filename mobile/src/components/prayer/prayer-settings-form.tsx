import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  getCurrentCoordinates,
  isDeviceLocationAvailable,
} from '@/features/prayer/prayer-location-device';
import {
  PRAYER_ADJUSTMENT_KEYS,
  PRAYER_MADHAB_OPTIONS,
  PRAYER_METHOD_OPTIONS,
  PRAYER_TIMEZONE_OPTIONS,
} from '@/features/prayer/prayer-service';
import type {
  PrayerAdjustments,
  PrayerCalculationMethod,
  PrayerMadhab,
  PrayerSettings,
  PrayerSettingsDraft,
  PrayerTimeKey,
} from '@/features/prayer/prayer-service';

import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
type PrayerSettingsFormProps = {
  settings: PrayerSettings | null;
  onSave: (draft: PrayerSettingsDraft) => Promise<PrayerSettings>;
};

const adjustmentLabels: Record<PrayerTimeKey, string> = {
  fajr: 'Subuh',
  dhuhr: 'Zuhur',
  asr: 'Asar',
  maghrib: 'Magrib',
  isha: 'Isya',
};

const defaultAdjustments: PrayerAdjustments = {
  fajr: 0,
  dhuhr: 0,
  asr: 0,
  maghrib: 0,
  isha: 0,
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Pengaturan jadwal salat gagal disimpan.';
}

function parseCoordinate(value: string, label: string, minimum: number, maximum: number) {
  const trimmed = value.trim();
  if (!/^-?\d{1,3}(?:\.\d+)?$/.test(trimmed)) {
    throw new Error(`${label} harus berupa angka koordinat dengan titik desimal.`);
  }

  const coordinate = Number(trimmed);
  if (!Number.isFinite(coordinate) || coordinate < minimum || coordinate > maximum) {
    throw new Error(`${label} harus di antara ${minimum} dan ${maximum}.`);
  }

  return coordinate;
}

function SelectionChips<T extends string>({
  label,
  options,
  selected,
  onSelect,
}: {
  label: string;
  options: { value: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <View className="gap-2">
      <Text className="text-[13px] font-medium text-foreground">{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((option) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: selected === option.value }}
            className={`min-h-10 items-center justify-center rounded-xl border px-3.5 py-2 ${
              selected === option.value ? 'border-brand bg-[#E9EEF3]' : 'border-border bg-card'
            }`}
            key={option.value}
            onPress={() => onSelect(option.value)}>
            <Text className="text-sm text-foreground">{option.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function PrayerSettingsForm({ settings, onSave }: PrayerSettingsFormProps) {
  const [latitude, setLatitude] = useState(settings?.latitude.toFixed(3) ?? '');
  const [longitude, setLongitude] = useState(settings?.longitude.toFixed(3) ?? '');
  const [calculationMethod, setCalculationMethod] =
    useState<PrayerCalculationMethod>(settings?.calculationMethod ?? 'indonesia');
  const [madhab, setMadhab] = useState<PrayerMadhab>(settings?.madhab ?? 'shafi');
  const [adjustments, setAdjustments] = useState<PrayerAdjustments>(
    settings?.adjustments ?? defaultAdjustments
  );
  const [timeZone, setTimeZone] = useState<string | null>(settings?.timeZone ?? null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function changeAdjustment(key: PrayerTimeKey, delta: number) {
    setAdjustments((current) => ({
      ...current,
      [key]: Math.min(60, Math.max(-60, current[key] + delta)),
    }));
  }

  async function fillDeviceLocation() {
    setError(null);
    setNotice(null);
    setIsLocating(true);
    try {
      const coordinates = await getCurrentCoordinates();
      setLatitude(coordinates.latitude.toFixed(3));
      setLongitude(coordinates.longitude.toFixed(3));
      setNotice('Koordinat dari perangkat sudah diisi. Tekan Simpan pengaturan untuk menerapkan.');
    } catch (locationError) {
      setError(getErrorMessage(locationError));
    } finally {
      setIsLocating(false);
    }
  }

  async function submit() {
    setError(null);
    try {
      const draft: PrayerSettingsDraft = {
        latitude: parseCoordinate(latitude, 'Lintang', -90, 90),
        longitude: parseCoordinate(longitude, 'Bujur', -180, 180),
        calculationMethod,
        madhab,
        adjustments,
        timeZone,
      };
      setIsSaving(true);
      const saved = await onSave(draft);
      setLatitude(saved.latitude.toFixed(3));
      setLongitude(saved.longitude.toFixed(3));
      setAdjustments(saved.adjustments);
      setTimeZone(saved.timeZone);
      setNotice('Pengaturan tersimpan.');
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle className="text-[15px]">Lokasi dan metode</CardTitle>
        <CardDescription>
          Koordinat disimpan per akun dengan presisi 3 desimal. Waktu ditampilkan mengikuti zona
          waktu perangkat.
        </CardDescription>
      </CardHeader>
      <CardContent className="gap-4">
        {Platform.OS !== 'web' && isDeviceLocationAvailable() ? (
          <Button
            accessibilityLabel="Pakai lokasi perangkat saat ini"
            disabled={isLocating || isSaving}
            onPress={() => void fillDeviceLocation()}
            variant="outline">
            <Text className="text-foreground">
              {isLocating ? 'Mengambil lokasi...' : 'Pakai lokasi saat ini'}
            </Text>
          </Button>
        ) : (
          <Text className="text-xs leading-5 text-muted-foreground">
            {Platform.OS === 'web'
              ? 'Lokasi otomatis hanya tersedia di aplikasi Android atau iOS. Isi koordinat manual di bawah.'
              : 'Lokasi otomatis belum ada di build ini (modul expo-location belum terpasang). Isi koordinat manual atau build ulang dev client.'}
          </Text>
        )}

        <View className="flex-row gap-3">
          <View className="min-w-0 flex-1 gap-2">
            <Text className="text-[13px] font-medium text-foreground">Lintang</Text>
            <TextField
              accessibilityLabel="Koordinat lintang"
              autoCapitalize="none"
              className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
              keyboardType="numbers-and-punctuation"
              onChangeText={setLatitude}
              placeholder="-6.208"
              placeholderTextColor="#94A3B8"
              value={latitude}
            />
          </View>
          <View className="min-w-0 flex-1 gap-2">
            <Text className="text-[13px] font-medium text-foreground">Bujur</Text>
            <TextField
              accessibilityLabel="Koordinat bujur"
              autoCapitalize="none"
              className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
              keyboardType="numbers-and-punctuation"
              onChangeText={setLongitude}
              placeholder="106.845"
              placeholderTextColor="#94A3B8"
              value={longitude}
            />
          </View>
        </View>

        <SelectionChips
          label="Metode perhitungan"
          onSelect={setCalculationMethod}
          options={PRAYER_METHOD_OPTIONS}
          selected={calculationMethod}
        />
        {calculationMethod === 'indonesia' ? (
          <Text className="text-xs leading-5 text-muted-foreground">
            Metode Indonesia memakai preset Singapore dari Adhan.js, yang mencakup Indonesia,
            Malaysia, dan Singapore.
          </Text>
        ) : null}
        <SelectionChips
          label="Mazhab waktu Asar"
          onSelect={setMadhab}
          options={PRAYER_MADHAB_OPTIONS}
          selected={madhab}
        />

        <View className="gap-2">
          <Text className="text-[13px] font-medium text-foreground">Zona waktu tampilan</Text>
          <View className="flex-row flex-wrap gap-2">
            {PRAYER_TIMEZONE_OPTIONS.map((option) => {
              const isActive = timeZone === option.value;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  className={`min-h-10 items-center justify-center rounded-xl border px-3.5 py-2 ${
                    isActive ? 'border-brand bg-[#E9EEF3]' : 'border-border bg-card'
                  }`}
                  key={option.value ?? 'device'}
                  onPress={() => setTimeZone(option.value)}>
                  <Text className="text-sm text-foreground">{option.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text className="text-xs leading-5 text-muted-foreground">
            Zona waktu mengubah jam yang ditampilkan dan tanggal hari ini. Perhitungan Adhan.js
            tetap memakai zona perangkat, jadi samakan dengan lokasi koordinatmu.
          </Text>
        </View>

        <View className="gap-2">
          <Text className="text-[13px] font-medium text-foreground">Penyesuaian menit per salat</Text>
          <Text className="text-xs leading-5 text-muted-foreground">
            Positif memperlambat, negatif mempercepat. Dipakai untuk menyesuaikan dengan jadwal
            masjid setempat; rentang -60 sampai 60 menit.
          </Text>
          {PRAYER_ADJUSTMENT_KEYS.map((key) => (
            <View
              className="flex-row items-center justify-between gap-3"
              key={key}>
              <Text className="text-sm text-foreground">{adjustmentLabels[key]}</Text>
              <View className="flex-row items-center gap-3">
                <Button
                  accessibilityLabel={`Kurangi penyesuaian ${adjustmentLabels[key]}`}
                  disabled={adjustments[key] <= -60}
                  onPress={() => changeAdjustment(key, -1)}
                  size="sm"
                  variant="outline">
                  <Text className="text-foreground">−</Text>
                </Button>
                <Text className="min-w-[44px] text-center text-sm font-semibold text-foreground">
                  {adjustments[key] > 0 ? `+${adjustments[key]}` : adjustments[key]}
                </Text>
                <Button
                  accessibilityLabel={`Tambah penyesuaian ${adjustmentLabels[key]}`}
                  disabled={adjustments[key] >= 60}
                  onPress={() => changeAdjustment(key, 1)}
                  size="sm"
                  variant="outline">
                  <Text className="text-foreground">+</Text>
                </Button>
              </View>
            </View>
          ))}
        </View>

        {notice ? (
          <Text className="text-sm leading-5 text-foreground">{notice}</Text>
        ) : null}
        {error ? (
          <Text accessibilityRole="alert" className="text-sm leading-5 text-destructive">
            {error}
          </Text>
        ) : null}
        <Button className="h-12" disabled={isSaving} onPress={() => void submit()}>
          {isSaving ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text className="text-primary-foreground">Simpan pengaturan</Text>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}

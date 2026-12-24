import { useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import {
  PRAYER_MADHAB_OPTIONS,
  PRAYER_METHOD_OPTIONS,
} from '@/features/prayer/prayer-service';
import type {
  PrayerCalculationMethod,
  PrayerMadhab,
  PrayerSettings,
  PrayerSettingsDraft,
} from '@/features/prayer/prayer-service';

type PrayerSettingsFormProps = {
  settings: PrayerSettings | null;
  onSave: (draft: PrayerSettingsDraft) => Promise<PrayerSettings>;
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
      <Text className="text-sm font-medium text-foreground">{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((option) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: selected === option.value }}
            className={`rounded-full border px-3 py-2 ${
              selected === option.value ? 'border-primary bg-secondary' : 'border-border bg-card'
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
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    try {
      const draft: PrayerSettingsDraft = {
        latitude: parseCoordinate(latitude, 'Lintang', -90, 90),
        longitude: parseCoordinate(longitude, 'Bujur', -180, 180),
        calculationMethod,
        madhab,
      };
      setIsSaving(true);
      const saved = await onSave(draft);
      setLatitude(saved.latitude.toFixed(3));
      setLongitude(saved.longitude.toFixed(3));
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle className="text-lg">Lokasi dan metode</CardTitle>
        <CardDescription>
          Koordinat disimpan per akun dengan presisi 3 desimal. Waktu ditampilkan mengikuti zona
          waktu perangkat.
        </CardDescription>
      </CardHeader>
      <CardContent className="gap-4">
        <View className="flex-row gap-3">
          <View className="min-w-0 flex-1 gap-2">
            <Text className="text-sm font-medium text-foreground">Lintang</Text>
            <TextInput
              accessibilityLabel="Koordinat lintang"
              autoCapitalize="none"
              className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
              keyboardType="numbers-and-punctuation"
              onChangeText={setLatitude}
              placeholder="-6.208"
              placeholderTextColor="#a39a8c"
              value={latitude}
            />
          </View>
          <View className="min-w-0 flex-1 gap-2">
            <Text className="text-sm font-medium text-foreground">Bujur</Text>
            <TextInput
              accessibilityLabel="Koordinat bujur"
              autoCapitalize="none"
              className="h-12 rounded-xl border border-border bg-card px-3 text-base text-foreground"
              keyboardType="numbers-and-punctuation"
              onChangeText={setLongitude}
              placeholder="106.845"
              placeholderTextColor="#a39a8c"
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

        {error ? (
          <Text accessibilityRole="alert" className="text-sm leading-5 text-destructive">
            {error}
          </Text>
        ) : null}
        <Button className="h-12" disabled={isSaving} onPress={() => void submit()}>
          {isSaving ? (
            <ActivityIndicator color="#1a1206" />
          ) : (
            <Text className="text-primary-foreground">Simpan pengaturan</Text>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}

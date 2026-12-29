import { requireOptionalNativeModule } from 'expo-modules-core';

const REBUILD_MESSAGE =
  'Lokasi otomatis butuh build aplikasi baru (modul expo-location belum ada di build ini). Isi koordinat manual atau build ulang dev client.';

function roundCoordinate(value: number) {
  const rounded = Math.round(value * 1000) / 1000;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function isDeviceLocationAvailable() {
  try {
    return requireOptionalNativeModule('ExpoLocation') !== null;
  } catch {
    return false;
  }
}

export async function getCurrentCoordinates(): Promise<{ latitude: number; longitude: number }> {
  if (!isDeviceLocationAvailable()) {
    throw new Error(REBUILD_MESSAGE);
  }

  const Location = await import('expo-location');
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    throw new Error(
      'Izin lokasi ditolak. Isi koordinat manual atau aktifkan izin lokasi di pengaturan perangkat.'
    );
  }
  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Low,
  });
  return {
    latitude: roundCoordinate(position.coords.latitude),
    longitude: roundCoordinate(position.coords.longitude),
  };
}

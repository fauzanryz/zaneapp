export function isDeviceLocationAvailable() {
  return false;
}

export async function getCurrentCoordinates(): Promise<{ latitude: number; longitude: number }> {
  throw new Error('Lokasi otomatis hanya tersedia di aplikasi Android atau iOS.');
}

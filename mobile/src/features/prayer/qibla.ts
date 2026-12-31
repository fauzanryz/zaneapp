const KAABA_LATITUDE = 21.4225;
const KAABA_LONGITUDE = 39.8262;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

export function qiblaBearing(latitude: number, longitude: number) {
  const lat = toRadians(latitude);
  const kaabaLat = toRadians(KAABA_LATITUDE);
  const deltaLongitude = toRadians(KAABA_LONGITUDE - longitude);
  const y = Math.sin(deltaLongitude) * Math.cos(kaabaLat);
  const x =
    Math.cos(lat) * Math.sin(kaabaLat) -
    Math.sin(lat) * Math.cos(kaabaLat) * Math.cos(deltaLongitude);
  const bearing = (Math.atan2(y, x) * 180) / Math.PI;
  return (bearing + 360) % 360;
}

export function compassHeadingFromMagnetometer(x: number, y: number) {
  const angle = (Math.atan2(y, x) * 180) / Math.PI;
  return (angle + 360) % 360;
}

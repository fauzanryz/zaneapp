import test from 'node:test';
import assert from 'node:assert/strict';

import { describeWeatherCode, formatTemperature } from './weather-domain.ts';

test('maps WMO weather codes to Indonesian labels and kinds', () => {
  assert.deepEqual(describeWeatherCode(0), { kind: 'clear', label: 'Cerah' });
  assert.deepEqual(describeWeatherCode(2), { kind: 'cloud', label: 'Berawan' });
  assert.deepEqual(describeWeatherCode(45), { kind: 'fog', label: 'Berkabut' });
  assert.deepEqual(describeWeatherCode(53), { kind: 'drizzle', label: 'Gerimis' });
  assert.deepEqual(describeWeatherCode(80), { kind: 'rain', label: 'Hujan' });
  assert.deepEqual(describeWeatherCode(95), { kind: 'storm', label: 'Badai petir' });
  assert.equal(describeWeatherCode(999).kind, 'cloud');
});

test('rounds temperature for display', () => {
  assert.equal(formatTemperature(29.6), '30°C');
  assert.equal(formatTemperature(24.2), '24°C');
});

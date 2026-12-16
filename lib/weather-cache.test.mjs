import assert from 'node:assert/strict';
import test from 'node:test';
import { parseWeatherData } from './api.ts';
import { parseCachedForecast, FORECAST_MAX_AGE } from './weather-cache.ts';

const DAY = 86_400;
const START = 1_000 * DAY; // Local midnight of the first forecast day, in seconds.
const SAVED_AT = (START + 20 * 3_600) * 1_000;
const tokyo = { lat: 35.6895, lon: 139.6917 };

const forecast = () => {
  const hours = Array.from({ length: 72 }, (_, index) => START + index * 3_600);
  return {
    savedAt: SAVED_AT,
    units: 'metric',
    data: {
      name: 'Tokyo, Japan', latitude: tokyo.lat, longitude: tokyo.lon, timezone: 'Asia/Tokyo',
      current: { time: SAVED_AT / 1_000, temperature_2m: 6, weather_code: 2, is_day: 0 },
      hourly: { time: hours, temperature_2m: hours.map(() => 6), weather_code: hours.map(() => 2), is_day: hours.map(() => 1) },
      daily: {
        time: [START, START + DAY, START + 2 * DAY],
        weather_code: [1, 2, 3], temperature_2m_max: [10, 20, 30], temperature_2m_min: [1, 2, 3],
        sunrise: [START + 1, START + DAY + 1, null], sunset: [START + 2, START + DAY + 2, null],
      },
    },
  };
};
const restore = (value, location = tokyo, now = SAVED_AT + 60_000) => parseCachedForecast(value, location, parseWeatherData, now);

test('restores a recent forecast for the same place after a storage round trip', () => {
  const restored = restore(JSON.parse(JSON.stringify(forecast())));
  assert.equal(restored.data.name, 'Tokyo, Japan');
  assert.equal(restored.units, 'metric');
  assert.deepEqual(restored.data.daily.temperature_2m_max, [10, 20, 30]);
});

test('drops days that ended since the forecast was saved', () => {
  const restored = restore(forecast(), tokyo, (START + DAY + 3_600) * 1_000);
  assert.deepEqual(restored.data.daily.temperature_2m_max, [20, 30]);
  assert.deepEqual(restored.data.daily.sunrise, [START + DAY + 1, null]);
});

test('ignores forecasts that are old, for another place, or corrupt', () => {
  assert.equal(restore(forecast(), tokyo, SAVED_AT + FORECAST_MAX_AGE), null);
  assert.equal(restore(forecast(), tokyo, SAVED_AT - 1), null);
  assert.equal(restore(forecast(), { lat: 48.85, lon: 2.35 }), null);
  assert.equal(restore(forecast(), { lat: null, lon: null }), null);
  for (const value of [null, 'x', {}, { ...forecast(), units: 'kelvin' }, { ...forecast(), data: {} }]) {
    assert.equal(restore(value), null);
  }
});

import type { WeatherData } from './types';

export interface CachedForecast {
  savedAt: number;
  units: 'metric' | 'imperial';
  data: WeatherData;
}

type ParseWeatherData = (value: unknown) => WeatherData | null;

export const FORECAST_STORAGE_KEY = 'weather-last-forecast';
export const FORECAST_MAX_AGE = 24 * 3_600_000;

// Views treat the first daily entry as today, so drop days that have since ended.
function dropPastDays(data: WeatherData, now: number): WeatherData {
  const today = data.daily.time.findLastIndex((time) => time * 1000 <= now);
  if (today <= 0) return data;

  const daily = Object.fromEntries(Object.entries(data.daily).map(([key, values]) =>
    [key, Array.isArray(values) ? values.slice(today) : values])) as WeatherData['daily'];
  return { ...data, daily };
}

/** Returns the saved forecast only if it is valid, recent, and for the requested place. */
export function parseCachedForecast(
  value: unknown,
  location: { lat: number | null; lon: number | null },
  parseData: ParseWeatherData,
  now = Date.now(),
): CachedForecast | null {
  if (!value || typeof value !== 'object') return null;
  const { savedAt, units, data: rawData } = value as CachedForecast;
  if (typeof savedAt !== 'number' || !(savedAt <= now && now - savedAt < FORECAST_MAX_AGE)) return null;
  if (units !== 'metric' && units !== 'imperial') return null;

  const data = parseData(rawData);
  if (!data || location.lat === null || location.lon === null ||
    data.latitude !== location.lat || data.longitude !== location.lon) return null;
  return { savedAt, units, data: dropPastDays(data, now) };
}

export function readCachedForecast(location: { lat: number | null; lon: number | null }, parseData: ParseWeatherData): CachedForecast | null {
  try {
    return parseCachedForecast(JSON.parse(localStorage.getItem(FORECAST_STORAGE_KEY) || 'null'), location, parseData);
  } catch {
    return null;
  }
}

export function saveCachedForecast(forecast: CachedForecast) {
  try {
    localStorage.setItem(FORECAST_STORAGE_KEY, JSON.stringify(forecast));
  } catch {
    // The forecast stays usable for this visit when browser storage is unavailable.
  }
}

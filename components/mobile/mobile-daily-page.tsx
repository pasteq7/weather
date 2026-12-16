import { Droplets } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { WeatherData } from '@/lib/types';
import { formatDayLabel, mapWmoToWeather } from '@/lib/utils';
import MobilePageHeader from './mobile-page-header';
import MobileWeatherIcon from './mobile-weather-icon';
import type { MobileLabels } from './mobile-types';

export default function MobileDailyPage({
  data,
  labels,
  onBack,
}: {
  data: WeatherData;
  labels: MobileLabels;
  onBack: () => void;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const days = data.daily.time.slice(0, 7);

  return (
    <div className="mobile-page mobile-page--detail mobile-page--daily">
      <MobilePageHeader title={labels.daily} backLabel={labels.back} onBack={onBack} />
      <section className="mobile-daily-list">
        {days.map((time, index) => {
          const { descriptionKey } = mapWmoToWeather(data.daily.weather_code[index], 1);
          const nextDay = data.daily.time[index + 1] ?? time + 86400;
          const rainValues = data.hourly.time.flatMap((hour, hourIndex) =>
            hour >= time && hour < nextDay ? [data.hourly.precipitation_probability[hourIndex]] : []);
          const rain = rainValues.length && rainValues.every((value): value is number => value !== null)
            ? `${Math.max(...rainValues)}%` : '--';

          return (
            <article key={time}>
              <div className="mobile-daily-list__date">
                <strong>{formatDay(time, data.timezone, locale)}</strong>
                <span>{formatDayLabel(time, data.timezone, locale, { day: 'numeric', month: 'short' })}</span>
              </div>
              <MobileWeatherIcon code={data.daily.weather_code[index]} className="mobile-daily-list__icon" />
              <div className="mobile-daily-list__condition">
                <strong>{Math.round(data.daily.temperature_2m_max[index])}° <span>/ {Math.round(data.daily.temperature_2m_min[index])}°</span></strong>
                <small>{t(`WMO.${descriptionKey}`)}</small>
              </div>
              <span className="mobile-daily-list__rain"><Droplets />{rain}</span>
            </article>
          );
        })}
      </section>
    </div>
  );
}

function formatDay(timestamp: number, timezone: string, locale: string) {
  const label = formatDayLabel(timestamp, timezone, locale, { weekday: 'long' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

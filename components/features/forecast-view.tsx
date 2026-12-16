// components/features/forecast-view.tsx

'use client';

import { lazy, memo, Suspense, useMemo, useCallback, useState, useEffect, useRef, type MouseEvent } from 'react';
import { useViewPreference } from '@/hooks/use-view-preference'; 
import { Card, CardContent } from '@/components/ui/card';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { BarChart, List, Thermometer, Wind, Droplets } from 'lucide-react';
import { formatDayLabel, formatTemperature, mapWmoToWeather, cn } from '@/lib/utils';
import { WeatherData, DailyDataPoint, HourlyDataPoint } from '@/lib/types';
import CurrentWeatherIcon from '../icons/current-weather-icon';
import { Skeleton } from '../ui/skeleton';
import { useTranslations, useLocale } from 'next-intl';
import type { ForecastChartPoint } from './forecast-chart';

const ForecastChart = lazy(() => import('./forecast-chart'));

const DAILY_FORECAST_DAYS = 14;

function useHorizontalMouseDrag() {
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => () => cleanupRef.current?.(), []);

  const handleMouseDown = useCallback((event: MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;

    const scrollElement = event.currentTarget;
    const startX = event.clientX;
    const startScrollLeft = scrollElement.scrollLeft;

    const handleMouseMove = (moveEvent: globalThis.MouseEvent) => {
      const distance = moveEvent.clientX - startX;
      if (Math.abs(distance) < 2) return;

      scrollElement.classList.add('is-dragging');
      scrollElement.scrollLeft = startScrollLeft - distance;
    };

    const handleMouseUp = () => {
      scrollElement.classList.remove('is-dragging');
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      cleanupRef.current = null;
    };

    cleanupRef.current?.();
    cleanupRef.current = handleMouseUp;
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    event.preventDefault();
  }, []);

  return { onMouseDown: handleMouseDown };
}

function DailyForecastItem({ day, units, timezone, chartId, itemIndex, locale }: { 
  day: DailyDataPoint; 
  units: string; 
  timezone: string; 
  chartId: string;
  itemIndex: number;
  locale: string;
}) {
  const t = useTranslations('WMO');
  const [isHovered, setIsHovered] = useState(false);
  const [maxTemp, maxTempUnit] = formatTemperature(day.temperature_2m_max, units);
  const [minTemp] = formatTemperature(day.temperature_2m_min, units);
  const { icon, descriptionKey } = mapWmoToWeather(day.weather_code, 1);
  const description = t(descriptionKey);
  const dayLabel = formatDayLabel(day.time, timezone, locale, { weekday: 'long' });
  const capitalizedDayLabel = dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1);

  return (
    <div 
      className="forecast-item flex h-full min-w-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-md px-2 py-1 text-center"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <p className="forecast-item__label max-w-full truncate text-sm font-medium">{capitalizedDayLabel}</p>
      <div className="forecast-item__icon relative flex items-center justify-center">
        <div className={cn("forecast-item__glyph h-full w-full transition-opacity duration-300", { "opacity-0": isHovered })}>
          <div 
            key={`${chartId}-daily-${day.time}-${itemIndex}`} 
            className="weather-icon-container h-full w-full"
            style={{ isolation: 'isolate' }}
          >
            <CurrentWeatherIcon iconCode={icon} className="h-full w-full" />
          </div>
        </div>
        <div className={cn("forecast-item__description absolute inset-0 flex items-center justify-center p-1 text-center transition-opacity duration-300", { "opacity-0": !isHovered, "pointer-events-none": !isHovered })}>
          <p className="text-xs capitalize">{description}</p>
        </div>
      </div>
      <div className="forecast-item__value text-sm">
        <span className="font-semibold">{maxTemp}{maxTempUnit}</span>
        <span className="text-muted-foreground"> / {minTemp}{maxTempUnit}</span>
      </div>
    </div>
  );
}

function HourlyForecastItem({ 
  hour, 
  units, 
  timezone, 
  chartId, 
  itemIndex,
  locale
}: { 
  hour: HourlyDataPoint; 
  units: string; 
  timezone: string; 
  chartId: string;
  itemIndex: number;
  locale: string;
}) {
  const t = useTranslations('WMO');
  const [isHovered, setIsHovered] = useState(false);
  const [temp, tempUnit] = formatTemperature(hour.temperature_2m, units);
  const { icon, descriptionKey } = mapWmoToWeather(hour.weather_code, hour.is_day);
  const description = t(descriptionKey);
  const timeLabel = new Date(hour.time * 1000).toLocaleTimeString(locale, { 
    hour: '2-digit', 
    minute: '2-digit', 
    hour12: units === 'imperial', 
    timeZone: timezone 
  });

  return (
    <div 
      className="forecast-item flex h-full min-w-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-md px-2 py-1 text-center"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <p className="forecast-item__label text-sm font-medium tabular-nums">{timeLabel}</p>
      <div className="forecast-item__icon relative flex items-center justify-center">
        <div className={cn("forecast-item__glyph h-full w-full transition-opacity duration-300", { "opacity-0": isHovered })}>
          <div 
            key={`${chartId}-hourly-${hour.time}-${itemIndex}`} 
            className="weather-icon-container h-full w-full"
            style={{ isolation: 'isolate' }}
          >
            <CurrentWeatherIcon iconCode={icon} className="h-full w-full" />
          </div>
        </div>
        <div className={cn("forecast-item__description absolute inset-0 flex items-center justify-center p-1 text-center transition-opacity duration-300", { "opacity-0": !isHovered, "pointer-events-none": !isHovered })}>
          <p className="text-xs capitalize">{description}</p>
        </div>
      </div>
      <p className="forecast-item__value text-base font-semibold">{temp}{tempUnit}</p>
    </div>
  );
}

const MemoDailyForecastItem = memo(DailyForecastItem);
const MemoHourlyForecastItem = memo(HourlyForecastItem);

interface ForecastViewProps {
  type: 'hourly' | 'daily';
  weatherData: WeatherData;
  units: string;
}

export default function ForecastView({ type, weatherData, units }: ForecastViewProps) {
  const t = useTranslations('Forecast');
  const locale = useLocale();
  const chartConfig = useMemo(() => ({
    temperature: {
      label: t('temperature'),
      color: "var(--accent)",
    },
    rain: {
      label: t('rain'),
      color: "var(--chart-2)",
    },
    wind: {
      label: t('wind'),
      color: "var(--chart-4)",
    },
  }), [t]);

  const { preferences, setPreferences } = useViewPreference(
    `${type}-compact`, 
    { 
      view: type === 'hourly' ? 'chart' : 'list', 
      displayModes: type === 'hourly' ? ['temperature', 'rain'] : ['temperature'] 
    }
  );
  const { view, displayModes } = preferences;
  const [isMounted, setIsMounted] = useState(false);
  const [currentTimestamp, setCurrentTimestamp] = useState(() => Math.floor(Date.now() / 1000));
  const horizontalMouseDrag = useHorizontalMouseDrag();

  // React registers wheel handlers as passive, so this one is attached directly
  // to be able to stop the page from scrolling along with the list.
  const listRef = useCallback((scrollElement: HTMLDivElement | null) => {
    if (!scrollElement) return;

    const handleWheel = (event: WheelEvent) => {
      // The browser already handles sideways trackpad scrolling.
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;

      const previousScrollLeft = scrollElement.scrollLeft;
      scrollElement.scrollLeft += event.deltaY;
      // At either end, let the page scroll instead.
      if (scrollElement.scrollLeft !== previousScrollLeft) event.preventDefault();
    };

    scrollElement.addEventListener('wheel', handleWheel, { passive: false });
    return () => scrollElement.removeEventListener('wheel', handleWheel);
  }, []);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (type !== 'hourly') return;

    let timeoutId: number | undefined;

    const updateCurrentTimestamp = () => {
      setCurrentTimestamp(Math.floor(Date.now() / 1000));
    };

    const scheduleNextMinute = () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      if (document.hidden) return;

      const delay = 60_050 - (Date.now() % 60_000);
      timeoutId = window.setTimeout(() => {
        updateCurrentTimestamp();
        scheduleNextMinute();
      }, delay);
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) updateCurrentTimestamp();
      scheduleNextMinute();
    };

    scheduleNextMinute();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [type]);

  const chartId = useMemo(() => 
    `forecast-${type}-${Date.now()}-${Math.random().toString(36).substr(2, 12)}`, 
    [type]
  );

  const handleViewChange = useCallback((value: string) => {
    if (value && (value === 'chart' || value === 'list')) {
      setPreferences({ view: value as 'chart' | 'list' });
    }
  }, [setPreferences]);

  const handleDisplayModesChange = useCallback((value: string[]) => {
    const newModes = ['temperature', ...value.filter(v => v !== 'temperature')];
    setPreferences({ displayModes: newModes });
  }, [setPreferences]);

  const config = useMemo(() => ({
    hourly: {
      title: t('hourlyTitle'),
      tickFormatter: (tick: number) => new Date(tick * 1000).toLocaleTimeString(locale, { 
        hour: '2-digit', 
        minute: '2-digit', 
        hour12: units === 'imperial',
        timeZone: weatherData.timezone
      }),
    },
    daily: {
      title: t('dailyTitle'),
      tickFormatter: (tick: number) => formatDayLabel(tick, weatherData.timezone, locale, { 
        month: 'short', 
        day: 'numeric' 
      }),
    },
  }), [units, t, locale, weatherData.timezone]);

  const chartData = useMemo(() => {
    if (view !== 'chart') return [];
    if (!weatherData?.hourly?.time || !weatherData?.daily?.time?.[0]) return [];
    const { time, temperature_2m, precipitation_probability, wind_speed_10m } = weatherData.hourly;

    let startIndex;
    if (type === 'hourly') {
      startIndex = time.findIndex(t => t >= currentTimestamp);
    } else {
      const firstDayTimestamp = weatherData.daily.time[0];
      const startTimestamp = Math.max(currentTimestamp, firstDayTimestamp);
      startIndex = time.findIndex(t => t >= startTimestamp);
    }

    if (startIndex === -1) return [];

    const dataSlice = type === 'hourly' ? 24 : DAILY_FORECAST_DAYS * 24;

    return time.slice(startIndex, startIndex + dataSlice).map((t, i) => ({
      time: t,
      temperature: temperature_2m[startIndex + i],
      rain: precipitation_probability[startIndex + i],
      wind: wind_speed_10m[startIndex + i],
    }));
  }, [weatherData, type, currentTimestamp, view]);

  const hourlyTicks = useMemo(() => {
    if (type !== 'hourly' || !chartData.length) return undefined;
    const ticks = [];
    for (let i = 0; i < chartData.length; i += 6) {
      ticks.push(chartData[i].time);
    }
    return ticks;
  }, [chartData, type]);

  const listData = useMemo(() => {
    if (view !== 'list') return [];
    if (type === 'daily') {
      return weatherData.daily.time.slice(0, DAILY_FORECAST_DAYS).map((t, i) => ({
        time: t,
        temperature_2m_max: weatherData.daily.temperature_2m_max[i],
        temperature_2m_min: weatherData.daily.temperature_2m_min[i],
        weather_code: weatherData.daily.weather_code[i],
      }));
    } else {
      const { hourly, daily } = weatherData;

      if (
        !hourly?.time?.length ||
        !daily?.time?.length ||
        !daily?.sunrise?.length ||
        !daily?.sunset?.length ||
        !hourly?.temperature_2m?.length ||
        !hourly?.weather_code?.length
      ) {
        return [];
      }
      
      const { wind_speed_10m } = hourly;
      
      const startIndex = hourly.time.findIndex(t => t >= currentTimestamp);

      if (startIndex === -1) {
        return [];
      }

      const result: HourlyDataPoint[] = [];
      for (let i = 0; i < 8; i++) {
        const hourlyIndex = startIndex + (i * 3);

        if (hourlyIndex >= hourly.time.length) {
          break;
        }
        
        const hourTimestamp = hourly.time[hourlyIndex];
        const dayIndex = daily.time.findLastIndex(dayStart => hourTimestamp >= dayStart);

        if (dayIndex === -1) {
          continue;
        }

        const sunrise = daily.sunrise[dayIndex];
        const sunset = daily.sunset[dayIndex];
        const temperature = hourly.temperature_2m[hourlyIndex];
        const weather_code = hourly.weather_code[hourlyIndex];
        const precipitation_probability = hourly.precipitation_probability[hourlyIndex];
        const current_wind_speed = wind_speed_10m[hourlyIndex];
        const visibility = hourly.visibility[hourlyIndex];

        if (temperature === undefined || weather_code === undefined || precipitation_probability === undefined || current_wind_speed === undefined || visibility === undefined) {
          continue;
        }

        const calculatedIsDay = sunrise !== null && sunset !== null && sunrise !== undefined && sunset !== undefined
          ? (hourTimestamp >= sunrise && hourTimestamp < sunset ? 1 : 0)
          : hourly.is_day[hourlyIndex];

        result.push({
          time: hourTimestamp,
          temperature_2m: temperature,
          weather_code: weather_code,
          is_day: calculatedIsDay,
          precipitation_probability: precipitation_probability,
          wind_speed_10m: current_wind_speed,
          visibility: visibility,
        });
      }
      return result;
    }
  }, [weatherData, type, currentTimestamp, view]);

  const listItemWidth = type === 'daily'
    ? "basis-[calc((100%-0.75rem)/4)] min-[50rem]:basis-[calc((100%-1.5rem)/7)]"
    : "basis-[calc((100%-0.75rem)/4)] min-[72rem]:basis-[calc((100%-1.75rem)/8)]";

  const tempMetrics = useMemo(() => {
    if (!chartData.length) return { domain: [0, 0], min: 0, max: 0, ticks: [0] };
    const temps = chartData.map(d => d.temperature);
    const min = Math.min(...temps);
    const max = Math.max(...temps);
    const padding = (max - min) * 0.2 || 5;
    const domainMin = Math.floor(min - padding);
    const domainMax = Math.ceil(max + padding);
    
    return {
      domain: [domainMin, domainMax],
      min: Math.round(min),
      max: Math.round(max),
      ticks: [Math.round(min), Math.round(max)]
    };
  }, [chartData]);
  
  const midnightTimestamps = useMemo(() => weatherData.daily.time || [], [weatherData.daily.time]);
  const daySeparators = useMemo(() => {
    if (!chartData.length) return [];

    const chartStart = chartData[0].time;
    const chartEnd = chartData[chartData.length - 1].time;

    return midnightTimestamps.filter((time) => time > chartStart && time < chartEnd);
  }, [chartData, midnightTimestamps]);

  const dailyTicks = useMemo(() => {
    if (type !== 'daily') return undefined;
    return midnightTimestamps
      .slice(1, DAILY_FORECAST_DAYS)
      .filter((_, index) => index % 2 === 0);
  }, [midnightTimestamps, type]);

  const visibleLegendItems = useMemo(() => (
    displayModes
      .filter((mode): mode is keyof typeof chartConfig => mode in chartConfig)
      .map((mode) => chartConfig[mode])
  ), [chartConfig, displayModes]);

  return (
    <Card className={cn("forecast-card weather-surface shrink-0 overflow-hidden rounded-lg border-border/25 py-0 shadow-none", type === 'hourly' ? "forecast-card--hourly" : "forecast-card--daily")}>
      <CardContent className="forecast-card__content flex h-full min-h-0 flex-col gap-2 px-3 py-3 sm:gap-2.5 sm:px-4 sm:py-3.5">
        <div className="forecast-card__header flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="forecast-card__title text-base font-semibold text-card-foreground/85">{config[type].title}</h3>
          <div className="forecast-card__controls flex w-full flex-wrap items-center justify-between gap-1.5 sm:w-auto sm:justify-end sm:gap-2">
            {view === 'chart' && (
              <TooltipProvider>
                <ToggleGroup 
                  type="multiple" 
                  variant="outline" 
                  size="sm" 
                  className="shrink-0"
                  value={displayModes} 
                  onValueChange={handleDisplayModesChange}
                >
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span>
                        <ToggleGroupItem 
                          value="temperature" 
                          aria-label="Temperature" 
                          disabled 
                          data-chart="temperature"
                        >
                          <Thermometer className="h-4 w-4" />
                        </ToggleGroupItem>
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{t('tempAlwaysShown')}</p>
                    </TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <ToggleGroupItem value="rain" aria-label="Rain" data-chart="rain">
                        <Droplets className="h-4 w-4" />
                      </ToggleGroupItem>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{t('toggleRain')}</p>
                    </TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <ToggleGroupItem value="wind" aria-label="Wind" data-chart="wind">
                        <Wind className="h-4 w-4" />
                      </ToggleGroupItem>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{t('toggleWind')}</p>
                    </TooltipContent>
                  </Tooltip>
                </ToggleGroup>
              </TooltipProvider>
            )}
            <TooltipProvider>
              <ToggleGroup 
                type="single" 
                variant="outline" 
                size="sm" 
                className="shrink-0"
                value={view} 
                onValueChange={handleViewChange}
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <ToggleGroupItem value="chart" aria-label="Chart view">
                      <BarChart className="h-4 w-4" />
                    </ToggleGroupItem>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{t('chartView')}</p>
                  </TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <ToggleGroupItem value="list" aria-label="List view">
                      <List className="h-4 w-4" />
                    </ToggleGroupItem>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{t('listView')}</p>
                  </TooltipContent>
                </Tooltip>
              </ToggleGroup>
            </TooltipProvider>
          </div>
        </div>
        <div
          className={cn(
            "forecast-card__legend flex min-h-3 flex-wrap items-center gap-3 text-xs font-medium text-muted-foreground/85 transition-opacity duration-300 sm:min-h-4",
            view === 'chart' ? "opacity-100" : "forecast-card__legend--inactive opacity-0"
          )}
          aria-hidden={view !== 'chart'}
        >
          {visibleLegendItems.map((item) => (
            <div key={item.label} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
              <span>{item.label}</span>
            </div>
          ))}
        </div>

        <div
          className={cn(
            "forecast-card__visual relative min-h-0 w-full flex-auto",
            type === 'hourly' && "h-[10rem] sm:h-[10.75rem] min-[72rem]:h-[7rem]",
            type === 'daily' && "h-[11.25rem] sm:h-[12.5rem] min-[72rem]:h-[8.25rem]"
          )}
        >
          {!isMounted ? (
            <Skeleton className="w-full h-full" />
          ) : (
            <>
              {/* Chart View */}
              {view === 'chart' && (
              <div className="absolute inset-0 h-full w-full">
                {!chartData.length ? <Skeleton className="h-full w-full" /> : (
                  <Suspense fallback={<Skeleton className="h-full w-full" />}>
                    <ForecastChart
                      chartConfig={chartConfig}
                      chartId={chartId}
                      data={chartData as ForecastChartPoint[]}
                      daySeparators={daySeparators}
                      displayModes={displayModes}
                      locale={locale}
                      tempDomain={tempMetrics.domain}
                      tempTicks={tempMetrics.ticks}
                      tickFormatter={config[type].tickFormatter}
                      ticks={type === 'daily' ? dailyTicks : hourlyTicks}
                      timezone={weatherData.timezone}
                      units={units}
                    />
                  </Suspense>
                )}
              </div>
              )}

              {/* List View */}
              {view === 'list' && (
              <div className="absolute inset-0 flex h-full flex-col gap-1 overflow-hidden">
                <div className="forecast-card__list-shell min-h-0 flex-1">
                  <div
                    className="forecast-card__list flex h-full cursor-grab touch-auto snap-x snap-mandatory gap-1 overflow-x-auto overflow-y-hidden select-none"
                    ref={listRef}
                    {...horizontalMouseDrag}
                  >
                    {type === 'daily'
                      ? (listData as DailyDataPoint[]).map((day, index) => (
                          <div key={`${day.time}-${index}`} className={cn("h-full min-w-0 shrink-0 snap-start", listItemWidth)}>
                            <MemoDailyForecastItem
                              day={day}
                              units={units}
                              timezone={weatherData.timezone}
                              chartId={chartId}
                              itemIndex={index}
                              locale={locale}
                            />
                          </div>
                        ))
                      : (listData as HourlyDataPoint[]).map((hour, index) => (
                          <div key={`${hour.time}-${index}`} className={cn("h-full min-w-0 shrink-0 snap-start", listItemWidth)}>
                            <MemoHourlyForecastItem
                              hour={hour}
                              units={units}
                              timezone={weatherData.timezone}
                              chartId={chartId}
                              itemIndex={index}
                              locale={locale}
                            />
                          </div>
                        ))
                    }
                  </div>
                </div>
              </div>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
    );
}

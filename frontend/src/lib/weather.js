import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, CloudDrizzle, Moon, Snowflake, Sun,
} from 'lucide-react';

/**
 * Live Durban-area weather from MET Norway's Locationforecast API.
 * Coordinates and the normalized forecast are cached locally until the later of
 * the response Expires time and Locationforecast's three-hour minimum interval
 * for locations outside the Nordic region.
 */
export const WEATHER_AREAS = [
  { id: 'durban', name: 'Durban', lat: -29.8579, lon: 31.0292 },
  { id: 'kwamashu', name: 'KwaMashu', lat: -29.75105, lon: 30.96204 },
  { id: 'umhlanga', name: 'Umhlanga', lat: -29.72528, lon: 31.08583 },
  { id: 'pinetown', name: 'Pinetown', lat: -29.82068, lon: 30.88674 },
  { id: 'phoenix', name: 'Phoenix', lat: -29.70306, lon: 31.0051 },
];

const CACHE_KEY = 'sya-weather-v2';
const AREA_KEY = 'sya-weather-area-v1';
const MIN_REFRESH_MS = 3 * 60 * 60 * 1000;
const TIME_ZONE = 'Africa/Johannesburg';

export const WEATHER_SOURCE = {
  name: 'MET Norway',
  url: 'https://api.met.no/weatherapi/locationforecast/2.0/documentation',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  dataPolicyUrl: 'https://data.norge.no/nlod/en/2.0/',
  note: 'Forecast data from MET Norway, adapted for display. Data are available under CC BY 4.0 and NLOD 2.0.',
};

export function weatherInfo(code) {
  if (code == null || code === '') return { label: 'Not provided', Icon: Cloud, tone: 'cloud' };
  const symbol = String(code).toLowerCase();
  if (symbol.includes('thunder')) return { label: 'Thunderstorm', Icon: CloudLightning, tone: 'storm' };
  if (symbol.includes('snow')) return { label: 'Snow', Icon: Snowflake, tone: 'rain' };
  if (symbol.includes('sleet')) return { label: 'Sleet', Icon: Snowflake, tone: 'rain' };
  if (symbol.includes('drizzle')) return { label: 'Drizzle', Icon: CloudDrizzle, tone: 'rain' };
  if (symbol.includes('rain')) {
    const label = symbol.includes('heavy') ? 'Heavy rain' : symbol.includes('light') ? 'Light rain' : 'Rain';
    return { label, Icon: CloudRain, tone: 'rain' };
  }
  if (symbol.includes('fog')) return { label: 'Fog', Icon: CloudFog, tone: 'fog' };
  if (symbol.includes('partlycloudy')) return { label: 'Partly cloudy', Icon: CloudSun, tone: 'cloud' };
  if (symbol.includes('cloudy')) return { label: 'Cloudy', Icon: Cloud, tone: 'cloud' };
  if (symbol.includes('fair')) {
    return symbol.includes('night')
      ? { label: 'Fair', Icon: Moon, tone: 'sun' }
      : { label: 'Fair', Icon: CloudSun, tone: 'sun' };
  }
  if (symbol.includes('clearsky') || symbol.includes('clear')) {
    return symbol.includes('night')
      ? { label: 'Clear sky', Icon: Moon, tone: 'sun' }
      : { label: 'Clear sky', Icon: Sun, tone: 'sun' };
  }
  return { label: 'Weather', Icon: Cloud, tone: 'cloud' };
}

export function formatSastTime(value, withDate = false) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-ZA', {
      timeZone: TIME_ZONE,
      ...(withDate ? { day: 'numeric', month: 'short' } : {}),
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(d);
  } catch (err) {
    return '';
  }
}

function readCache() {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    return {};
  }
}

function writeCache(areaId, entry) {
  try {
    const next = { ...readCache(), [areaId]: entry };
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(next));
  } catch (err) {
    /* storage blocked or full: the live data still shows for this visit */
  }
}

function storedArea() {
  try {
    const id = window.localStorage.getItem(AREA_KEY);
    return WEATHER_AREAS.some((a) => a.id === id) ? id : 'durban';
  } catch (err) {
    return 'durban';
  }
}

function truncateCoordinate(value) {
  return Math.trunc(Number(value) * 10000) / 10000;
}

function localDateKey(value) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(value));
  const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

function localHour(value) {
  return Number(new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value)));
}

function dayOffset(dateKey, offset) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + offset, 12));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function periodData(point) {
  const data = point?.data || {};
  return data.next_1_hours || data.next_6_hours || data.next_12_hours || null;
}

function forecastSymbol(point) {
  return periodData(point)?.summary?.symbol_code || null;
}

function precipitationAmount(point) {
  const period = periodData(point);
  const amount = period?.details?.precipitation_amount;
  return amount != null && amount !== '' && Number.isFinite(Number(amount)) ? Number(amount) : null;
}

function normalizeForecast(payload) {
  const points = payload?.properties?.timeseries;
  if (!Array.isArray(points) || points.length === 0) throw new Error('Weather response was incomplete');

  const usablePoints = points.filter((point) => point?.time && point?.data?.instant?.details);
  if (usablePoints.length === 0) throw new Error('Weather response had no forecast values');

  const currentPoint = usablePoints[0];
  const currentDetails = currentPoint.data.instant.details;
  const current = {
    time: currentPoint.time,
    temperature_2m: currentDetails.air_temperature ?? null,
    apparent_temperature: currentDetails.apparent_air_temperature ?? null,
    relative_humidity_2m: currentDetails.relative_humidity ?? null,
    weather_code: forecastSymbol(currentPoint),
    wind_speed_10m: currentDetails.wind_speed != null && Number.isFinite(Number(currentDetails.wind_speed)) ? Number(currentDetails.wind_speed) * 3.6 : null,
  };

  const hourly = {
    time: [],
    temperature_2m: [],
    precipitation_amount: [],
    weather_code: [],
  };
  usablePoints.forEach((point) => {
    const details = point.data.instant.details;
    hourly.time.push(point.time);
    hourly.temperature_2m.push(details.air_temperature ?? null);
    hourly.precipitation_amount.push(precipitationAmount(point));
    hourly.weather_code.push(forecastSymbol(point));
  });

  const today = localDateKey(currentPoint.time);
  const dailyTime = [];
  const dailyCode = [];
  const dailyMax = [];
  const dailyMin = [];

  for (let offset = 0; offset < 5; offset += 1) {
    const dateKey = dayOffset(today, offset);
    const dayPoints = usablePoints.filter((point) => localDateKey(point.time) === dateKey);
    if (dayPoints.length === 0) continue;

    const temperatures = dayPoints
      .map((point) => point.data.instant.details.air_temperature)
      .filter((value) => value != null && value !== '' && Number.isFinite(Number(value)))
      .map(Number);
    const representative = dayPoints
      .filter((point) => forecastSymbol(point))
      .sort((a, b) => Math.abs(localHour(a.time) - 12) - Math.abs(localHour(b.time) - 12))[0];

    dailyTime.push(dateKey);
    dailyCode.push(representative ? forecastSymbol(representative) : null);
    dailyMax.push(temperatures.length ? Math.max(...temperatures) : null);
    dailyMin.push(temperatures.length ? Math.min(...temperatures) : null);
  }

  return {
    current,
    hourly,
    daily: {
      time: dailyTime,
      weather_code: dailyCode,
      temperature_2m_max: dailyMax,
      temperature_2m_min: dailyMin,
    },
  };
}

async function fetchWeather(area) {
  const params = new URLSearchParams({
    lat: String(truncateCoordinate(area.lat)),
    lon: String(truncateCoordinate(area.lon)),
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    // Keep this a simple browser CORS request: the browser supplies Origin automatically.
    const res = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?${params.toString()}`, {
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Weather service returned ${res.status}`);
    const payload = await res.json();
    const data = normalizeForecast(payload);
    return { data, expiresAt: res.headers.get('Expires') };
  } finally {
    clearTimeout(timer);
  }
}

function cacheExpiry(fetchedAt, responseExpiresAt) {
  const fetchedMs = Date.parse(fetchedAt);
  const headerMs = Date.parse(responseExpiresAt || '');
  const minimumMs = fetchedMs + MIN_REFRESH_MS;
  return new Date(Math.max(Number.isFinite(headerMs) ? headerMs : 0, minimumMs)).toISOString();
}

function isFreshCache(entry) {
  if (!entry?.data || !entry?.fetchedAt) return false;
  const expiresMs = Date.parse(entry.expiresAt || '');
  if (Number.isFinite(expiresMs)) return Date.now() < expiresMs;
  const fetchedMs = Date.parse(entry.fetchedAt);
  return Number.isFinite(fetchedMs) && Date.now() < fetchedMs + MIN_REFRESH_MS;
}

export function useWeather() {
  const [areaId, setAreaIdState] = useState(storedArea);
  const [state, setState] = useState({
    status: 'loading', data: null, fetchedAt: null, error: null, refreshing: false, stale: false,
  });
  const requestRef = useRef(0);
  const area = WEATHER_AREAS.find((a) => a.id === areaId) || WEATHER_AREAS[0];

  const load = useCallback(async () => {
    const req = ++requestRef.current;
    const cached = readCache()[area.id];

    // A manual refresh checks the cache too; it never overrides the provider's interval.
    if (isFreshCache(cached)) {
      setState({
        status: 'ready', data: cached.data, fetchedAt: cached.fetchedAt, error: null, refreshing: false, stale: false,
      });
      return;
    }
    if (cached?.data) {
      setState({
        status: 'ready', data: cached.data, fetchedAt: cached.fetchedAt, error: null, refreshing: true, stale: true,
      });
    } else {
      setState({ status: 'loading', data: null, fetchedAt: null, error: null, refreshing: true, stale: false });
    }

    try {
      const result = await fetchWeather(area);
      const fetchedAt = new Date().toISOString();
      const expiresAt = cacheExpiry(fetchedAt, result.expiresAt);
      writeCache(area.id, { fetchedAt, expiresAt, data: result.data });
      if (req !== requestRef.current) return;
      setState({ status: 'ready', data: result.data, fetchedAt, error: null, refreshing: false, stale: false });
    } catch (err) {
      if (req !== requestRef.current) return;
      if (cached?.data) {
        setState({
          status: 'ready',
          data: cached.data,
          fetchedAt: cached.fetchedAt,
          error: 'Live refresh failed. Showing the last saved forecast from this device.',
          refreshing: false,
          stale: true,
        });
      } else {
        setState({
          status: 'error',
          data: null,
          fetchedAt: null,
          error: 'The weather service could not be reached. Check your connection and try again.',
          refreshing: false,
          stale: false,
        });
      }
    }
  }, [area]);

  useEffect(() => {
    load();
    return () => {
      requestRef.current += 1;
    };
  }, [load]);

  const setArea = (id) => {
    if (!WEATHER_AREAS.some((a) => a.id === id)) return;
    setAreaIdState(id);
    try {
      window.localStorage.setItem(AREA_KEY, id);
    } catch (err) {
      /* ignore */
    }
  };

  const refresh = () => load();

  return { area, areas: WEATHER_AREAS, weather: state, setArea, refresh };
}

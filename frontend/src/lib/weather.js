import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, CloudDrizzle, Moon, Snowflake, Sun,
} from 'lucide-react';

/**
 * Live Durban-area weather from Open-Meteo (free, keyless).
 * Area coordinates come from the Open-Meteo geocoding API and are stored here so the
 * forecast request is a single small call. Results are cached in localStorage for 20 minutes.
 */
export const WEATHER_AREAS = [
  { id: 'durban', name: 'Durban', lat: -29.8579, lon: 31.0292 },
  { id: 'kwamashu', name: 'KwaMashu', lat: -29.75105, lon: 30.96204 },
  { id: 'umhlanga', name: 'Umhlanga', lat: -29.72528, lon: 31.08583 },
  { id: 'pinetown', name: 'Pinetown', lat: -29.82068, lon: 30.88674 },
  { id: 'phoenix', name: 'Phoenix', lat: -29.70306, lon: 31.0051 },
];

const CACHE_KEY = 'sya-weather-v1';
const AREA_KEY = 'sya-weather-area-v1';
const CACHE_MS = 20 * 60 * 1000;

export const WEATHER_SOURCE = {
  name: 'Open-Meteo',
  url: 'https://open-meteo.com/',
  note: 'Forecast data by Open-Meteo (CC BY 4.0). Area coordinates from Open-Meteo geocoding.',
};

export function weatherInfo(code) {
  if (code == null || code === '') return { label: 'Not provided', Icon: Cloud, tone: 'cloud' };
  const c = Number(code);
  if (c === 0) return { label: 'Clear sky', Icon: Sun, tone: 'sun' };
  if (c === 1) return { label: 'Mainly clear', Icon: CloudSun, tone: 'sun' };
  if (c === 2) return { label: 'Partly cloudy', Icon: CloudSun, tone: 'cloud' };
  if (c === 3) return { label: 'Overcast', Icon: Cloud, tone: 'cloud' };
  if (c === 45 || c === 48) return { label: 'Fog', Icon: CloudFog, tone: 'fog' };
  if ([51, 53, 55, 56, 57].includes(c)) return { label: 'Drizzle', Icon: CloudDrizzle, tone: 'rain' };
  if ([61, 63, 65, 66, 67].includes(c)) return { label: 'Rain', Icon: CloudRain, tone: 'rain' };
  if ([71, 73, 75, 77, 85, 86].includes(c)) return { label: 'Snow', Icon: Snowflake, tone: 'rain' };
  if ([80, 81, 82].includes(c)) return { label: 'Rain showers', Icon: CloudRain, tone: 'rain' };
  if ([95, 96, 99].includes(c)) return { label: 'Thunderstorm', Icon: CloudLightning, tone: 'storm' };
  return { label: 'Weather', Icon: c === 0 ? Moon : Cloud, tone: 'cloud' };
}

export function formatSastTime(value, withDate = false) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('en-ZA', {
      timeZone: 'Africa/Johannesburg',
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

async function fetchWeather(area) {
  const params = new URLSearchParams({
    latitude: String(area.lat),
    longitude: String(area.lon),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    hourly: 'temperature_2m,precipitation_probability,weather_code',
    timezone: 'Africa/Johannesburg',
    forecast_days: '6',
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, { signal: controller.signal });
    if (!res.ok) throw new Error(`Weather service returned ${res.status}`);
    const data = await res.json();
    if (!data?.current || !Array.isArray(data?.daily?.time)) throw new Error('Weather response was incomplete');
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export function useWeather() {
  const [areaId, setAreaIdState] = useState(storedArea);
  const [state, setState] = useState({
    status: 'loading', data: null, fetchedAt: null, error: null, refreshing: false, stale: false,
  });
  const requestRef = useRef(0);
  const area = WEATHER_AREAS.find((a) => a.id === areaId) || WEATHER_AREAS[0];

  const load = useCallback(async (force = false) => {
    const req = ++requestRef.current;
    const cached = readCache()[area.id];
    const cachedMs = cached?.fetchedAt ? Date.parse(cached.fetchedAt) : NaN;
    const fresh = Number.isFinite(cachedMs) && Date.now() - cachedMs < CACHE_MS;

    if (!force && fresh) {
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
      const data = await fetchWeather(area);
      const fetchedAt = new Date().toISOString();
      writeCache(area.id, { fetchedAt, data });
      if (req !== requestRef.current) return;
      setState({ status: 'ready', data, fetchedAt, error: null, refreshing: false, stale: false });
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
    load(false);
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

  const refresh = () => load(true);

  return { area, areas: WEATHER_AREAS, weather: state, setArea, refresh };
}

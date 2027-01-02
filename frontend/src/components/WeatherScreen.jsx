import React from 'react';
import {
  Droplets, ExternalLink, Loader2, MapPin, RefreshCw, Thermometer, Umbrella, Wind,
} from 'lucide-react';
import { WEATHER_SOURCE, formatSastTime, weatherInfo } from '../lib/weather';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const numberOrDash = (value) => value == null || !Number.isFinite(Number(value)) ? '—' : Math.round(Number(value));

function dayLabel(dateStr, index) {
  if (index === 0) return 'Today';
  if (index === 1) return 'Tomorrow';
  const d = new Date(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

const WeatherScreen = ({ weatherApi }) => {
  const { area, areas, weather, setArea, refresh } = weatherApi;
  const { status, data, fetchedAt, error, refreshing, stale } = weather;
  const current = data?.current;
  const daily = data?.daily;
  const hourly = data?.hourly;
  const info = current ? weatherInfo(current.weather_code) : null;
  const Icon = info?.Icon;

  // Next 8 forecast intervals; MET Norway timestamps are UTC and formatted as SAST below.
  let hours = [];
  if (current?.time && Array.isArray(hourly?.time)) {
    const hourPrefix = String(current.time).slice(0, 13);
    const start = hourly.time.findIndex((t) => String(t).slice(0, 13) === hourPrefix);
    if (start >= 0) {
      hours = hourly.time.slice(start, start + 8).map((t, i) => ({
        time: t,
        temp: hourly.temperature_2m?.[start + i],
        rain: hourly.precipitation_amount?.[start + i],
        code: hourly.weather_code?.[start + i],
      }));
    }
  }

  return (
    <div className="space-y-4">
      {/* Area switcher */}
      <section className="rounded-3xl bg-[#0F3D2E] text-white p-4 sm:p-6 relative overflow-hidden shadow-xl shadow-[#0F3D2E]/10">
        <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-[#FFB81C]/20 blur-2xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#FFB81C]">Weather forecast</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight flex items-center gap-2">
              <MapPin className="w-6 h-6 text-[#FFB81C]" /> {area.name}
            </h2>
          </div>
          <button
            onClick={refresh}
            disabled={refreshing}
            className="shrink-0 inline-flex items-center gap-2 rounded-full bg-[#FFB81C] hover:bg-[#ffc94a] disabled:opacity-70 text-[#1a1a1a] font-extrabold text-sm px-4 py-2.5"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        <div className="relative flex gap-2 overflow-x-auto mt-4 pb-1 no-scrollbar">
          {areas.map((a) => (
            <button
              key={a.id}
              onClick={() => setArea(a.id)}
              aria-pressed={area.id === a.id}
              className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-extrabold border transition-colors ${
                area.id === a.id ? 'bg-white text-[#0F3D2E] border-white' : 'bg-white/10 border-white/15 text-white/80 hover:bg-white/20'
              }`}
            >
              {a.name}
            </button>
          ))}
        </div>

        {/* Current conditions */}
        <div className="relative mt-5">
          {status === 'loading' && (
            <div className="flex items-center gap-3 py-6 text-white/80">
              <Loader2 className="w-7 h-7 animate-spin text-[#FFB81C]" />
              <span className="font-semibold">Fetching the forecast for {area.name}…</span>
            </div>
          )}
          {status === 'error' && (
            <div className="rounded-2xl bg-white/10 border border-white/15 p-4">
              <p className="font-bold">Weather is unavailable right now.</p>
              <p className="text-sm text-white/70 mt-1">{error}</p>
              <button onClick={refresh} className="mt-3 rounded-full bg-[#FFB81C] text-[#1a1a1a] font-extrabold px-4 py-2 text-sm">Try again</button>
            </div>
          )}
          {current && Icon && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex items-center gap-4 flex-1">
                <div className="w-20 h-20 rounded-3xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <Icon className="w-12 h-12 text-[#FFB81C] animate-float" />
                </div>
                <div>
                  <div className="flex items-end gap-2">
                    <span className="font-display text-5xl sm:text-6xl font-extrabold leading-none">{numberOrDash(current.temperature_2m)}°</span>
                    <span className="text-lg font-bold text-white/80 pb-1">C</span>
                  </div>
                  <p className="font-extrabold text-lg mt-1">{info.label}</p>
                  {current.apparent_temperature != null && <p className="text-sm text-white/65">Feels like {numberOrDash(current.apparent_temperature)}°C</p>}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:w-72">
                <div className="rounded-2xl bg-white/10 px-3 py-2.5 text-center">
                  <Thermometer className="w-4 h-4 text-[#FFB81C] mx-auto mb-1" />
                  <div className="text-sm font-extrabold">{numberOrDash(daily?.temperature_2m_max?.[0])}° / {numberOrDash(daily?.temperature_2m_min?.[0])}°</div>
                  <div className="text-[10px] uppercase tracking-wide text-white/55 font-bold">High / low</div>
                </div>
                <div className="rounded-2xl bg-white/10 px-3 py-2.5 text-center">
                  <Droplets className="w-4 h-4 text-[#FFB81C] mx-auto mb-1" />
                  <div className="text-sm font-extrabold">{numberOrDash(current.relative_humidity_2m)}%</div>
                  <div className="text-[10px] uppercase tracking-wide text-white/55 font-bold">Humidity</div>
                </div>
                <div className="rounded-2xl bg-white/10 px-3 py-2.5 text-center">
                  <Wind className="w-4 h-4 text-[#FFB81C] mx-auto mb-1" />
                  <div className="text-sm font-extrabold">{numberOrDash(current.wind_speed_10m)} km/h</div>
                  <div className="text-[10px] uppercase tracking-wide text-white/55 font-bold">Wind</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {current && (
          <div className="relative flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/60 mt-4">
            <span>Forecast at {formatSastTime(current.time, true)} SAST</span>
            {fetchedAt && <span>Updated {formatSastTime(fetchedAt, true)} SAST</span>}
            {stale && <span className="text-[#FFD37A] font-semibold">Saved forecast on this device</span>}
          </div>
        )}
      </section>

      {error && status === 'ready' && (
        <div className="rounded-2xl bg-[#FFF3D6] border border-[#FFB81C]/50 px-4 py-3 text-sm text-[#7A4D00] font-semibold">{error}</div>
      )}

      {/* Forecast intervals */}
      {hours.length > 0 && (
        <section className="rounded-3xl bg-white border border-[#0F3D2E]/10 p-4 sm:p-5 shadow-sm">
          <h3 className="font-display text-lg font-extrabold text-[#0F3D2E] mb-3">Next few hours</h3>
          <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
            {hours.map((h, i) => {
              const hi = weatherInfo(h.code);
              const HIcon = hi.Icon;
              return (
                <div key={h.time} className={`shrink-0 w-[78px] rounded-2xl p-3 text-center ${i === 0 ? 'bg-[#0F3D2E] text-white' : 'bg-[#FFFDF7] text-[#0F3D2E] border border-[#0F3D2E]/10'}`}>
                  <div className={`text-[11px] font-extrabold ${i === 0 ? 'text-[#FFB81C]' : 'text-[#0F3D2E]/60'}`}>{formatSastTime(h.time)}</div>
                  <HIcon className={`w-6 h-6 mx-auto my-2 ${i === 0 ? 'text-[#FFB81C]' : 'text-[#0F3D2E]'}`} />
                  <div className="font-extrabold">{h.temp == null ? '—' : `${Math.round(h.temp)}°`}</div>
                  <div className={`text-[10px] font-bold mt-0.5 ${i === 0 ? 'text-white/65' : 'text-[#3B4A44]/70'}`}><Umbrella className="inline w-3 h-3" aria-label="Forecast rainfall" /> {h.rain == null ? '—' : `${Number(h.rain).toFixed(1)} mm`}</div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 5-day forecast */}
      {daily?.time?.length > 0 && (
        <section className="rounded-3xl bg-white border border-[#0F3D2E]/10 p-4 sm:p-5 shadow-sm">
          <h3 className="font-display text-lg font-extrabold text-[#0F3D2E] mb-3">5-day forecast</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {daily.time.map((day, i) => {
              const di = weatherInfo(daily.weather_code?.[i]);
              const DIcon = di.Icon;
              return (
                <div key={day} className="rounded-2xl bg-[#FFFDF7] border border-[#0F3D2E]/10 p-3.5 flex items-center gap-3">
                  <DIcon className="w-8 h-8 text-[#0F3D2E] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-[#0F3D2E] leading-tight">{dayLabel(day, i)}</div>
                    <div className="text-xs text-[#3B4A44]">{di.label}</div>
                    <div className="text-sm font-extrabold text-[#0F3D2E] mt-0.5">
                      {numberOrDash(daily.temperature_2m_max?.[i])}° <span className="text-[#3B4A44]/60 font-bold">{numberOrDash(daily.temperature_2m_min?.[i])}°</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Source and notes */}
      <div className="text-xs text-gray-500 px-1 space-y-1.5">
        <p>
          Forecast data from <a href={WEATHER_SOURCE.url} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-2">{WEATHER_SOURCE.name} <ExternalLink className="w-3 h-3 inline" /></a>, adapted for display under <a href={WEATHER_SOURCE.licenseUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-2">CC BY 4.0</a> and <a href={WEATHER_SOURCE.dataPolicyUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-2">NLOD 2.0</a>.
        </p>
        <p>Forecasts are cached on this device until the provider's Expires time and three-hour minimum request interval have both passed. Refresh checks for updates but cannot bypass that cache window.</p>
        <p>This direct browser forecast request shares your IP address and the selected area's coordinates with MET Norway.</p>
        <p>Forecasts can change. Check an official warning before travelling or working outdoors.</p>
      </div>
    </div>
  );
};

export default WeatherScreen;

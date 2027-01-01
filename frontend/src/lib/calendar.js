import { useCallback, useEffect, useState } from 'react';
import { applyHref } from './jobs';

export const HOLIDAY_URL = 'data/calendar.json';
export const REMINDERS_KEY = 'sya-reminders-v1';
export const MY_DATES_KEY = 'sya-my-dates-v1';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function toKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function sastTodayKey(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(date);
  } catch (err) {
    return date.toISOString().slice(0, 10);
  }
}

export function keyParts(key) {
  const m = String(key || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return { year: +m[1], month: +m[2] - 1, day: +m[3] };
}

export function addDaysKey(key, days) {
  const p = keyParts(key);
  if (!p) return key;
  const d = new Date(Date.UTC(p.year, p.month, p.day + days));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

export function longDate(key) {
  const p = keyParts(key);
  if (!p) return '';
  const d = new Date(Date.UTC(p.year, p.month, p.day, 12));
  try {
    return new Intl.DateTimeFormat('en-ZA', {
      timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    }).format(d);
  } catch (err) {
    return `${p.day} ${MONTHS[p.month]} ${p.year}`;
  }
}

export function shortDate(key) {
  const p = keyParts(key);
  if (!p) return '';
  return `${p.day} ${MONTHS_SHORT[p.month]}`;
}

export function monthLabel(year, month) {
  return `${MONTHS[month]} ${year}`;
}

export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/** Six-week grid starting on Monday, in UTC so daylight saving never shifts a day. */
export function monthGrid(year, month) {
  const first = new Date(Date.UTC(year, month, 1));
  const startOffset = (first.getUTCDay() + 6) % 7;
  const start = new Date(Date.UTC(year, month, 1 - startOffset));
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start.getTime());
    d.setUTCDate(start.getUTCDate() + i);
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth();
    const day = d.getUTCDate();
    return {
      key: toKey(y, m, day),
      day,
      inMonth: y === year && m === month,
      weekend: [0, 6].includes(d.getUTCDay()),
      weekdayLabel: WEEKDAYS[(d.getUTCDay() + 6) % 7],
    };
  });
}

export function daysUntil(key, todayKey = sastTodayKey()) {
  const a = keyParts(key);
  const b = keyParts(todayKey);
  if (!a || !b) return null;
  return Math.round((Date.UTC(a.year, a.month, a.day) - Date.UTC(b.year, b.month, b.day)) / 86400000);
}

export function useHolidayCalendar() {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, status: prev.data ? 'ready' : 'loading', error: null }));
    try {
      const res = await fetch(HOLIDAY_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error(`Holiday feed returned ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data?.holidays)) throw new Error('Holiday feed was incomplete');
      setState({ status: 'ready', data, error: null });
    } catch (err) {
      setState({ status: 'error', data: null, error: 'Public holiday data could not be loaded.' });
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}

export function buildEvents(jobs = [], holidays = [], myDates = []) {
  const events = [];
  holidays.forEach((h) => {
    if (!h?.date) return;
    events.push({
      id: `holiday-${h.date}-${h.name}`,
      type: 'holiday',
      date: h.date,
      title: h.name || h.localName || 'Public holiday',
      subtitle: 'Public holiday',
      note: h.localName && h.localName !== h.name ? h.localName : '',
      source: 'Nager.Date public holidays API',
    });
  });
  jobs.forEach((job) => {
    if (!job?.closing || !keyParts(job.closing)) return;
    events.push({
      id: `closing-${job.key || job.id || job.title}`,
      type: 'closing',
      date: String(job.closing).slice(0, 10),
      title: job.title,
      subtitle: 'Application closes',
      note: [job.employer, job.area].filter(Boolean).join(' · '),
      employer: job.employer,
      href: applyHref(job),
      source: job.source || 'Job listing',
      jobKey: job.key,
    });
  });
  (myDates || []).forEach((item) => {
    if (!item?.date || !item?.title) return;
    events.push({
      id: `mine-${item.id}`,
      type: 'mine',
      date: item.date,
      title: item.title,
      subtitle: 'My date',
      note: item.note || '',
      source: 'Saved on this device',
      myId: item.id,
    });
  });
  return events.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

export function googleCalendarUrl(event) {
  if (!event?.date) return '';
  const start = event.date.replace(/-/g, '');
  const end = addDaysKey(event.date, 1).replace(/-/g, '');
  const prefix = event.type === 'closing' ? 'Closing date: ' : event.type === 'holiday' ? 'SA public holiday: ' : '';
  const details = [
    event.note,
    event.href ? `Apply: ${event.href}` : '',
    event.type === 'holiday' ? 'Source: Nager.Date public holidays API' : '',
  ].filter(Boolean).join('\n');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${prefix}${event.title}`,
    dates: `${start}/${end}`,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function readDeviceList(key) {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

export function writeDeviceList(key, list) {
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch (err) {
    /* storage blocked: keep the list for this visit */
  }
}

export function useDeviceList(key) {
  const [list, setList] = useState(() => readDeviceList(key));
  const update = (next) => {
    const value = typeof next === 'function' ? next(list) : next;
    setList(value);
    writeDeviceList(key, value);
  };
  return [list, update];
}

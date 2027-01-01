import React, { useMemo, useState } from 'react';
import {
  Bell, BellRing, Briefcase, CalendarDays, ChevronLeft, ChevronRight, ExternalLink, Plus, RefreshCw, Trash2, X,
} from 'lucide-react';
import {
  MY_DATES_KEY, REMINDERS_KEY, buildEvents, daysInMonth, daysUntil, googleCalendarUrl, keyParts,
  longDate, monthGrid, monthLabel, sastTodayKey, shortDate, useDeviceList,
} from '../lib/calendar';
import { formatSastTime } from '../lib/weather';

const EMPTY_HOLIDAYS = [];

const TYPE_STYLE = {
  holiday: { dot: 'bg-[#FFB81C]', chip: 'bg-[#FFF3D6] text-[#7A4D00]', icon: CalendarDays, label: 'Public holiday' },
  closing: { dot: 'bg-[#2E9E5B]', chip: 'bg-[#E7F3EC] text-[#0F3D2E]', icon: Briefcase, label: 'Job deadline' },
  mine: { dot: 'bg-[#7C5CFF]', chip: 'bg-[#EFEAFF] text-[#4B2FC8]', icon: Bell, label: 'My date' },
};

const CalendarScreen = ({ jobs = [], holidayState, onRefreshJobs }) => {
  const today = useMemo(() => sastTodayKey(), []);
  const [view, setView] = useState(() => {
    const p = keyParts(today);
    return { year: p.year, month: p.month };
  });
  const [selected, setSelected] = useState(today);
  const [filters, setFilters] = useState({ holiday: true, closing: true, mine: true });
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newDate, setNewDate] = useState(today);
  const [flash, setFlash] = useState('');
  const [reminders, setReminders] = useDeviceList(REMINDERS_KEY);
  const [myDates, setMyDates] = useDeviceList(MY_DATES_KEY);

  const holidays = holidayState?.data?.holidays || EMPTY_HOLIDAYS;
  const allEvents = useMemo(() => buildEvents(jobs, holidays, myDates), [jobs, holidays, myDates]);
  const shown = useMemo(
    () => allEvents.filter((e) => filters[e.type]),
    [allEvents, filters]
  );
  const byDate = useMemo(() => {
    const map = {};
    shown.forEach((e) => {
      if (!map[e.date]) map[e.date] = [];
      map[e.date].push(e);
    });
    return map;
  }, [shown]);

  const cells = useMemo(() => monthGrid(view.year, view.month), [view]);
  const selectedEvents = byDate[selected] || [];
  const upcoming = useMemo(() => shown.filter((e) => e.date >= today).slice(0, 4), [shown, today]);
  const reminderCount = reminders.length;

  const moveMonth = (delta) => {
    setView((prev) => {
      const d = new Date(Date.UTC(prev.year, prev.month + delta, 1));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
    });
  };

  const goToday = () => {
    const p = keyParts(today);
    setView({ year: p.year, month: p.month });
    setSelected(today);
    setNewDate(today);
  };

  const selectDay = (key) => {
    setSelected(key);
    setNewDate(key);
    setFlash('');
  };

  const toggleFilter = (type) => setFilters((prev) => ({ ...prev, [type]: !prev[type] }));

  const toggleReminder = (event) => {
    setReminders((prev) => (prev.includes(event.id) ? prev.filter((id) => id !== event.id) : [...prev, event.id]));
  };

  const addMyDate = (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title || !keyParts(newDate)) return;
    const item = { id: `d-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, date: newDate, title, note: newNote.trim() };
    setMyDates((prev) => [...prev, item]);
    setSelected(item.date);
    const p = keyParts(item.date);
    setView({ year: p.year, month: p.month });
    setNewTitle('');
    setNewNote('');
    setShowAdd(false);
    setFlash(`Saved “${title}” on ${shortDate(item.date)}. It stays on this device.`);
  };

  const removeMyDate = (event) => {
    setMyDates((prev) => prev.filter((x) => x.id !== event.myId));
    setReminders((prev) => prev.filter((id) => id !== event.id));
    setFlash('Personal date removed.');
  };

  const holidayUpdated = holidayState?.data?.generatedAt ? formatSastTime(holidayState.data.generatedAt, true) : '';

  return (
    <div className="space-y-4">
      {/* Month card */}
      <section className="rounded-3xl bg-[#0F3D2E] text-white p-4 sm:p-6 relative overflow-hidden shadow-xl shadow-[#0F3D2E]/10">
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-[#FFB81C]/20 blur-2xl" />
        <div className="relative flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#FFB81C]">Siyasebenza calendar</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">{monthLabel(view.year, view.month)}</h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => moveMonth(-1)} aria-label="Previous month" className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button onClick={goToday} className="h-10 px-3.5 rounded-full bg-[#FFB81C] text-[#1a1a1a] font-extrabold text-sm">Today</button>
            <button onClick={() => moveMonth(1)} aria-label="Next month" className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Layer chips */}
        <div className="relative flex gap-2 overflow-x-auto mt-4 pb-1 no-scrollbar">
          {Object.entries(TYPE_STYLE).map(([type, style]) => {
            const on = filters[type];
            return (
              <button
                key={type}
                onClick={() => toggleFilter(type)}
                aria-pressed={on}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border transition-colors ${
                  on ? 'bg-white/15 border-white/25 text-white' : 'bg-transparent border-white/10 text-white/40'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${style.dot} ${on ? '' : 'opacity-30'}`} />
                {style.label}
              </button>
            );
          })}
        </div>

        {/* Grid */}
        <div className="relative mt-4 grid grid-cols-7 gap-1 text-center">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
            <div key={`${d}-${i}`} className="text-[10px] font-extrabold uppercase tracking-wider text-white/45 py-1">{d}</div>
          ))}
          {cells.map((cell) => {
            const dayEvents = byDate[cell.key] || [];
            const isToday = cell.key === today;
            const isSelected = cell.key === selected;
            const isPast = cell.key < today;
            const reminded = dayEvents.some((e) => reminders.includes(e.id));
            return (
              <button
                key={cell.key}
                onClick={() => selectDay(cell.key)}
                aria-label={`${longDate(cell.key)}${dayEvents.length ? `, ${dayEvents.length} event${dayEvents.length === 1 ? '' : 's'}` : ''}`}
                aria-pressed={isSelected}
                className={`relative rounded-xl py-1.5 sm:py-2 flex flex-col items-center justify-center min-h-[42px] sm:min-h-[48px] transition-all ${
                  isSelected
                    ? 'bg-[#FFB81C] text-[#1a1a1a] shadow-md scale-[1.04]'
                    : isToday
                      ? 'bg-white/15 text-white ring-2 ring-[#FFB81C]/70'
                      : cell.inMonth
                        ? `hover:bg-white/10 ${isPast ? 'text-white/40' : 'text-white/90'}`
                        : 'text-white/20'
                }`}
              >
                <span className="text-sm sm:text-base font-extrabold leading-none">{cell.day}</span>
                <span className="flex items-center gap-0.5 h-1.5 mt-1">
                  {dayEvents.slice(0, 3).map((e) => (
                    <span key={e.id} className={`w-1.5 h-1.5 rounded-full ${TYPE_STYLE[e.type].dot} ${isSelected ? 'ring-1 ring-[#1a1a1a]/30' : ''}`} />
                  ))}
                </span>
                {reminded && (
                  <Bell className={`absolute top-1 right-1 w-2.5 h-2.5 ${isSelected ? 'text-[#1a1a1a]' : 'text-[#FFB81C]'}`} />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected day */}
      <section className="rounded-3xl bg-white border border-[#0F3D2E]/10 shadow-sm p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#0F3D2E]/50">Selected day</p>
            <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F3D2E] leading-tight">{longDate(selected)}</h3>
          </div>
          <span className="shrink-0 text-xs font-bold rounded-full bg-[#FFF8E7] text-[#7A4D00] px-3 py-1.5">
            {daysUntil(selected, today) === 0 ? 'Today' : daysUntil(selected, today) > 0 ? `In ${daysUntil(selected, today)} day${daysUntil(selected, today) === 1 ? '' : 's'}` : `${Math.abs(daysUntil(selected, today))} day${Math.abs(daysUntil(selected, today)) === 1 ? '' : 's'} ago`}
          </span>
        </div>

        <p className="mb-4 rounded-xl border border-[#FFB81C]/50 bg-[#FFF3D6] px-3.5 py-3 text-xs leading-relaxed text-[#694500]">
          <strong>Saved reminders are bookmarks only.</strong> Siyasebenza does not send push notifications. For an alert, add the event to Google Calendar and set a notification there.
        </p>

        {selectedEvents.length === 0 ? (
          <p className="text-sm text-[#3B4A44] bg-[#FFFDF7] rounded-2xl p-4 border border-dashed border-[#0F3D2E]/15">
            Nothing listed from the site’s sources on this day. You can add your own date, interview or deadline below.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {selectedEvents.map((event) => {
              const style = TYPE_STYLE[event.type];
              const Icon = style.icon;
              const reminded = reminders.includes(event.id);
              const gcal = googleCalendarUrl(event);
              return (
                <li key={event.id} className="rounded-2xl border border-[#0F3D2E]/10 p-4 bg-[#FFFDF7]">
                  <div className="flex items-start gap-3">
                    <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${style.chip}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[10px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-md ${style.chip}`}>{event.subtitle}</span>
                        {reminded && <span className="text-[10px] font-bold text-[#0F3D2E] inline-flex items-center gap-1"><BellRing className="w-3 h-3" /> Bookmarked</span>}
                      </div>
                      <p className="font-extrabold text-[#0F3D2E] leading-snug mt-1">{event.title}</p>
                      {event.note && <p className="text-sm text-[#3B4A44] mt-0.5">{event.note}</p>}
                      <p className="text-[11px] text-gray-500 mt-1">Source: {event.source}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <button
                      onClick={() => toggleReminder(event)}
                      aria-pressed={reminded}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold border-2 transition-colors ${
                        reminded ? 'bg-[#FFB81C] border-[#FFB81C] text-[#1a1a1a]' : 'bg-white border-[#0F3D2E]/15 text-[#0F3D2E] hover:border-[#FFB81C]'
                      }`}
                    >
                      {reminded ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                      {reminded ? 'Bookmarked' : 'Save reminder'}
                    </button>
                    {gcal && (
                      <a href={gcal} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold border-2 border-[#0F3D2E]/15 text-[#0F3D2E] hover:border-[#FFB81C]">
                        Add to Google Calendar <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {event.href && (
                      <a href={event.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold bg-[#0F3D2E] text-white">
                        Apply at source <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {event.type === 'mine' && (
                      <button onClick={() => removeMyDate(event)} aria-label={`Delete ${event.title}`} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-[#B42318] hover:bg-[#FFE9E3]">
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-4 pt-4 border-t border-dashed border-[#0F3D2E]/10">
          {!showAdd ? (
            <button
              onClick={() => { setShowAdd(true); setNewDate(selected); }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#0F3D2E] text-[#0F3D2E] hover:bg-[#0F3D2E] hover:text-white font-extrabold px-5 py-3 text-sm transition-colors"
            >
              <Plus className="w-4 h-4" /> Add my own date
            </button>
          ) : (
            <form onSubmit={addMyDate} className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-extrabold text-[#0F3D2E] text-sm">Add a personal date</p>
                <button type="button" onClick={() => setShowAdd(false)} aria-label="Close add date form" className="p-1.5 rounded-full hover:bg-gray-100"><X className="w-4 h-4 text-gray-500" /></button>
              </div>
              <div className="grid sm:grid-cols-[160px_1fr] gap-2.5">
                <label className="flex flex-col gap-1 text-xs font-bold text-[#0F3D2E]">
                  Date
                  <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} required className="rounded-xl border-2 border-[#0F3D2E]/15 px-3 py-2.5 text-sm bg-white outline-none focus:border-[#0F3D2E]" />
                </label>
                <label className="flex flex-col gap-1 text-xs font-bold text-[#0F3D2E]">
                  What is it?
                  <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} required maxLength={80} placeholder="e.g. Interview at 10:00, follow up on application" className="rounded-xl border-2 border-[#0F3D2E]/15 px-3 py-2.5 text-sm bg-white outline-none focus:border-[#0F3D2E]" />
                </label>
              </div>
              <label className="flex flex-col gap-1 text-xs font-bold text-[#0F3D2E]">
                Note (optional)
                <input value={newNote} onChange={(e) => setNewNote(e.target.value)} maxLength={160} placeholder="Place, contact person, documents to bring…" className="rounded-xl border-2 border-[#0F3D2E]/15 px-3 py-2.5 text-sm bg-white outline-none focus:border-[#0F3D2E]" />
              </label>
              <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-[#FFB81C] hover:bg-[#ffc94a] text-[#1a1a1a] font-extrabold px-5 py-3 text-sm">
                <Plus className="w-4 h-4" /> Save date on this device
              </button>
              <p className="text-[11px] text-gray-500">Personal dates and reminders stay in this browser only. No account is needed.</p>
            </form>
          )}
          {flash && <p role="status" className="mt-3 text-sm font-bold text-[#2E9E5B]">{flash}</p>}
        </div>
      </section>

      {/* Upcoming + reminders summary */}
      <section className="grid sm:grid-cols-2 gap-3">
        <div className="rounded-3xl bg-[#E7F3EC] p-4 sm:p-5">
          <h3 className="font-display text-lg font-extrabold text-[#0F3D2E] mb-3">Coming up</h3>
          {upcoming.length === 0 ? (
            <p className="text-sm text-[#3B4A44]">No upcoming holidays, job deadlines or personal dates are listed yet.</p>
          ) : (
            <ul className="space-y-2.5">
              {upcoming.map((e) => (
                <li key={e.id}>
                  <button onClick={() => { selectDay(e.date); const p = keyParts(e.date); setView({ year: p.year, month: p.month }); }} className="w-full text-left flex items-start gap-2.5 hover:opacity-80">
                    <span className={`mt-1 w-2 h-2 rounded-full shrink-0 ${TYPE_STYLE[e.type].dot}`} />
                    <span className="min-w-0">
                      <span className="block text-sm font-extrabold text-[#0F3D2E] leading-snug">{e.title}</span>
                      <span className="block text-xs text-[#3B4A44]">{shortDate(e.date)} · {e.subtitle}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-3xl bg-white border border-[#0F3D2E]/10 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-[#0F3D2E] mb-2">
            <BellRing className="w-4 h-4 text-[#FFB81C]" />
            <h3 className="font-display text-lg font-extrabold">My reminders</h3>
          </div>
          <p className="text-sm text-[#3B4A44]">
            {reminderCount === 0
              ? 'No reminders bookmarked yet. Tap an event, then “Save reminder”.'
              : `${reminderCount} event reminder${reminderCount === 1 ? '' : 's'} bookmarked on this device. No push notifications are sent.`}
          </p>
          {reminderCount > 0 && (
            <button onClick={() => setReminders([])} className="mt-3 text-xs font-bold text-[#B42318] underline underline-offset-2">Clear all reminders</button>
          )}
        </div>
      </section>

      {/* Data note */}
      <div className="text-xs text-gray-500 px-1 space-y-1.5">
        <button onClick={() => { holidayState?.reload?.(); onRefreshJobs?.(); }} className="inline-flex items-center gap-1.5 rounded-full border border-[#0F3D2E]/20 px-3 py-2 font-bold text-[#0F3D2E] hover:border-[#FFB81C]"><RefreshCw className="w-3.5 h-3.5" /> Refresh calendar data</button>
        <p>Only job closing dates we know about are shown. Check the original advert; other jobs may close without appearing here.</p>
        {holidayState?.status === 'loading' && <p>Loading South African public holidays…</p>}
        {holidayState?.status === 'error' && <p className="text-[#B42318] font-semibold">Public holiday data could not be loaded. Job closing dates and your own dates still work.</p>}
        {holidayState?.status === 'ready' && holidayState.data && !holidayState.data.ok && (
          <p className="text-[#7A4D00] font-semibold">The holiday feed had a problem at the last refresh. Showing the last verified holidays where available — check the Government Gazette for once-off changes.</p>
        )}
        <p>
          Public holidays: <a href="https://date.nager.at/Api" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Nager.Date</a>
          {holidayUpdated ? ` · refreshed ${holidayUpdated} SAST` : ''}. Job deadlines come from the live job feed and approved Sheet. It does not know once-off declared holidays; add any personal or once-off date yourself.
        </p>
      </div>
    </div>
  );
};

export default CalendarScreen;

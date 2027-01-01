import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock, Flame, Lightbulb, Mail, MapPin, RefreshCw, Send, ExternalLink, CheckCircle2, Wifi } from 'lucide-react';
import { applyHref, formatShort, timeAgo } from '../lib/jobs';

const PREFS_KEY = 'sya-digest-prefs-v1';
const DEFAULT_PREFS = { fresh: true, closing: true, tip: true, remote: false };

function loadPrefs() {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch (err) {
    /* ignore */
  }
  return DEFAULT_PREFS;
}

function sastTime(iso) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
  } catch (err) {
    return '';
  }
}

function sastDate(date) {
  const parts = new Intl.DateTimeFormat('en-ZA', {
    timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date).reduce((all, part) => ({ ...all, [part.type]: part.value }), {});
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function longDate(dateStr) {
  const d = dateStr ? new Date(dateStr + 'T12:00:00Z') : new Date();
  try {
    return new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  } catch (err) {
    return d.toDateString();
  }
}

const Toggle = ({ on, onClick, children }) => (
  <button
    onClick={onClick}
    aria-pressed={on}
    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold border-2 transition-all ${
      on ? 'bg-[#FFB81C] border-[#FFB81C] text-[#1a1a1a]' : 'bg-white border-[#0F3D2E]/15 text-[#0F3D2E]/60 hover:border-[#0F3D2E]/40'
    }`}
  >
    {on ? <CheckCircle2 className="w-4 h-4" /> : <span className="w-4 h-4 rounded-full border-2 border-current inline-block" />}
    {children}
  </button>
);

const Digest = ({ jobs = [], digest = null }) => {
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [now] = useState(() => new Date());

  useEffect(() => {
    setPrefs(loadPrefs());
  }, []);

  const togglePref = (key) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch (err) {
        /* ignore */
      }
      return next;
    });
  };

  const today = digest?.date || sastDate(now);

  const fresh = useMemo(
    () => jobs.filter((j) => j.published && String(j.published).slice(0, 10) === today).sort((a, b) => String(b.published).localeCompare(String(a.published))),
    [jobs, today]
  );
  const latest = useMemo(
    () => [...jobs].sort((a, b) => String(b.published || '').localeCompare(String(a.published || ''))).slice(0, 3),
    [jobs]
  );
  const closing = useMemo(
    () => jobs.filter((j) => j.daysLeft !== null && j.daysLeft >= 0 && j.daysLeft <= 7).sort((a, b) => a.daysLeft - b.daysLeft),
    [jobs]
  );
  const remote = useMemo(() => jobs.filter((j) => j.remote), [jobs]);

  const freshList = fresh.length ? fresh.slice(0, 5) : latest;
  const refreshMs = Date.parse(digest?.generatedAt || '');
  const refreshAge = now.getTime() - refreshMs;
  const refreshFresh = Number.isFinite(refreshMs) && refreshAge >= 0 && refreshAge <= 36 * 60 * 60 * 1000;
  const refreshedDate = Number.isFinite(refreshMs) ? sastDate(new Date(refreshMs)) : '';
  const refreshStatus = !digest?.generatedAt
    ? 'Refresh status unavailable'
    : refreshFresh
      ? `Last refreshed ${refreshedDate} at ${sastTime(digest.generatedAt)} SAST`
      : `Last refresh ${refreshedDate} at ${sastTime(digest.generatedAt)} SAST — data may be out of date`;

  const subscribeText = () => {
    const wants = [];
    if (prefs.fresh) wants.push('new jobs');
    if (prefs.closing) wants.push('closing soon reminders');
    if (prefs.tip) wants.push('daily tips');
    if (prefs.remote) wants.push('remote jobs');
    return `Hi Siyasebenza, I would like to request the daily jobs digest on WhatsApp if it is available. My interests: ${wants.join(', ') || 'no preferences selected'}. Please reply to confirm whether delivery has been set up.`;
  };

  const stats = [
    { label: 'Listings shown', value: jobs.length, icon: CalendarDays },
    { label: 'Published today', value: fresh.length, icon: Flame },
    { label: 'Closing ≤7 days', value: closing.length, icon: Clock },
    { label: 'Remote', value: remote.length, icon: Wifi },
  ];

  return (
    <div className="relative rounded-3xl bg-[#FFF8E7] border-2 border-[#0F3D2E]/10 overflow-hidden">
      {/* Masthead */}
      <div className="bg-[#0F3D2E] text-white px-5 sm:px-8 pt-6 pb-7 relative overflow-hidden">
        <div className="absolute -right-10 -bottom-14 w-48 h-48 rounded-full bg-[#FFB81C]/15 blur-2xl" />
        <div className="flex flex-wrap items-center gap-2 text-[#FFB81C] text-xs font-extrabold uppercase tracking-[0.2em] mb-2">
          <RefreshCw className="w-4 h-4" /> Morning Digest
        </div>
        <h3 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight relative">{longDate(today)}</h3>
        <p className="text-white/75 text-sm mt-2 relative">
          {refreshStatus} · {jobs.length} listings shown · source links are kept with each listing
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5 relative">
          {stats.map((s) => (
            <div key={s.label} className="bg-white/10 backdrop-blur rounded-2xl px-3.5 py-3 border border-white/10">
              <div className="text-2xl font-extrabold text-white">{s.value}</div>
              <div className="text-[11px] uppercase tracking-wide text-white/70 font-bold flex items-center gap-1"><s.icon className="w-3.5 h-3.5" />{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="px-5 sm:px-8 py-6">
        {/* What do you want in your digest? */}
        <div className="mb-6">
          <p className="text-sm font-extrabold text-[#0F3D2E] mb-2">Make it yours — choose what you want to see:</p>
          <div className="flex flex-wrap gap-2">
            <Toggle on={prefs.fresh} onClick={() => togglePref('fresh')}>New jobs</Toggle>
            <Toggle on={prefs.closing} onClick={() => togglePref('closing')}>Closing soon</Toggle>
            <Toggle on={prefs.tip} onClick={() => togglePref('tip')}>Daily tip</Toggle>
            <Toggle on={prefs.remote} onClick={() => togglePref('remote')}>Remote jobs</Toggle>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-5">
          {/* New jobs */}
          {prefs.fresh && (
            <section className="bg-white rounded-2xl border border-[#0F3D2E]/10 p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h4 className="font-display text-xl font-extrabold text-[#0F3D2E] flex items-center gap-2"><Flame className="w-5 h-5 text-[#FF6B4A]" /> Published today</h4>
                <span className="text-xs font-bold text-gray-500">{fresh.length ? `${fresh.length} new` : 'Latest listings'}</span>
              </div>
              {fresh.length === 0 && (
                <p className="text-sm text-gray-600 mb-3">No listings were marked as published today. Here are the latest dated listings:</p>
              )}
              <ul className="space-y-3">
                {freshList.map((job) => (
                  <li key={job.key} className="flex items-start gap-3">
                    <span className="mt-1.5 w-2 h-2 rounded-full bg-[#FFB81C] shrink-0" />
                    <div className="min-w-0">
                      <a href={applyHref(job) || '#jobs'} target="_blank" rel="noopener noreferrer" className="font-bold text-[#0F3D2E] hover:underline leading-snug inline-flex items-start gap-1">
                        {job.title} <ExternalLink className="w-3.5 h-3.5 mt-1 shrink-0 opacity-60" />
                      </a>
                      <p className="text-sm text-gray-600 truncate">
                        {job.employer}{job.area ? ` · ${job.area}` : ''} · {timeAgo(job.published)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Closing soon */}
          {prefs.closing && (
            <section className="bg-white rounded-2xl border border-[#0F3D2E]/10 p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h4 className="font-display text-xl font-extrabold text-[#0F3D2E] flex items-center gap-2"><Clock className="w-5 h-5 text-[#B42318]" /> Closing in 7 days</h4>
                <span className="text-xs font-bold text-gray-500">{closing.length} closing</span>
              </div>
              {closing.length === 0 ? (
                <p className="text-sm text-gray-600">No verified closing dates fall in the next 7 days. Listings without a closing date may still close; check the original source.</p>
              ) : (
                <ul className="space-y-3">
                  {closing.slice(0, 6).map((job) => (
                    <li key={job.key} className="flex items-start gap-3">
                      <span className={`mt-0.5 shrink-0 text-xs font-extrabold rounded-lg px-2 py-1 ${job.daysLeft <= 1 ? 'bg-[#FFE9E3] text-[#B42318]' : 'bg-[#FFF3D6] text-[#8a5a00]'}`}>
                        {job.daysLeft === 0 ? 'Today' : `${job.daysLeft}d`}
                      </span>
                      <div className="min-w-0">
                        <a href={applyHref(job) || '#jobs'} target="_blank" rel="noopener noreferrer" className="font-bold text-[#0F3D2E] hover:underline leading-snug">
                          {job.title}
                        </a>
                        <p className="text-sm text-gray-600 truncate">{job.employer} · closes {formatShort(job.closing)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Remote */}
          {prefs.remote && (
            <section className="bg-white rounded-2xl border border-[#0F3D2E]/10 p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h4 className="font-display text-xl font-extrabold text-[#0F3D2E] flex items-center gap-2"><Wifi className="w-5 h-5 text-[#1D4ED8]" /> Remote listings</h4>
                <span className="text-xs font-bold text-gray-500">{remote.length} jobs</span>
              </div>
              {remote.length === 0 ? (
                <p className="text-sm text-gray-600">No remote listings are available in the current feed snapshot.</p>
              ) : (
                <ul className="space-y-3">
                  {remote.slice(0, 6).map((job) => (
                    <li key={job.key} className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 mt-1 text-gray-400 shrink-0" />
                      <div className="min-w-0">
                        <a href={applyHref(job) || '#jobs'} target="_blank" rel="noopener noreferrer" className="font-bold text-[#0F3D2E] hover:underline leading-snug">{job.title}</a>
                        <p className="text-sm text-gray-600 truncate">{job.employer} · {job.area}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Tip of the day */}
          {prefs.tip && digest?.tip && (
            <section className="bg-[#0F3D2E] text-white rounded-2xl p-5 relative overflow-hidden">
              <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-[#FFB81C]/20 blur-xl" />
              <div className="flex items-center gap-2 text-[#FFB81C] text-xs font-extrabold uppercase tracking-widest mb-2 relative">
                <Lightbulb className="w-4 h-4" /> Tip of the day
              </div>
              <h4 className="font-display text-xl font-extrabold mb-2 relative">{digest.tip.title}</h4>
              <p className="text-white/80 text-sm leading-relaxed relative">{digest.tip.body}</p>
            </section>
          )}
        </div>

        {/* Subscribe + source health */}
        <div className="mt-6 bg-white rounded-2xl border border-[#0F3D2E]/10 p-5 flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1">
            <h4 className="font-extrabold text-[#0F3D2E] flex items-center gap-2"><Send className="w-4 h-4" /> Want the digest sent to you?</h4>
            <p className="text-sm text-gray-600 mt-1">
              These buttons prepare a request in WhatsApp or email. You choose whether to send it, and the team must reply to confirm any setup; daily delivery is not automatic or guaranteed.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`https://wa.me/27653670112?text=${encodeURIComponent(subscribeText())}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#1fb958] text-white font-extrabold px-5 py-3 rounded-full"
            >
              Request on WhatsApp
            </a>
            <a
              href={`mailto:Siyasebenza.careers@gmail.com?subject=${encodeURIComponent('Daily digest')}&body=${encodeURIComponent(subscribeText())}`}
              className="inline-flex items-center gap-2 border-2 border-[#0F3D2E]/15 hover:border-[#0F3D2E] text-[#0F3D2E] font-bold px-4 py-3 rounded-full text-sm"
            >
              <Mail className="w-4 h-4" /> Request by email
            </a>
          </div>
        </div>

        {digest?.sources?.length > 0 && (
          <div className="mt-4 text-xs text-gray-500 flex flex-wrap gap-x-4 gap-y-1">
            <span className="font-bold text-gray-600">Source status at last refresh:</span>
            {digest.sources.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1">
                <span className={`w-2 h-2 rounded-full ${s.ok && (s.id !== 'kzn' || s.secureTransport === true) ? 'bg-[#2E9E5B]' : 'bg-[#B42318]'}`} />
                {s.name} {s.ok && (s.id !== 'kzn' || s.secureTransport === true)
                  ? `${s.count} listed`
                  : s.ok
                    ? 'unverified; listings hidden'
                    : 'unavailable; cached listings withheld'}
              </span>
            ))}
            <span className="w-full text-gray-400">Approved listings from the Siyasebenza sheet are also shown on the board.</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default Digest;

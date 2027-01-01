import React, { useMemo, useRef } from 'react';
import {
  Bookmark, BookmarkCheck, Building2, Clock, ExternalLink, MapPin, RotateCcw, Sparkles, X,
} from 'lucide-react';
import { useQuest, toggleSave } from '../lib/quest';
import { applyHref, formatDay, sourceShort, timeAgo } from '../lib/jobs';
import { useDeviceList } from '../lib/calendar';

const SKIPPED_KEY = 'sya-swipe-skipped-v1';

const JobSwipe = ({ jobs = [], onBrowse }) => {
  const quest = useQuest();
  const touchStart = useRef(null);
  const savedSet = useMemo(() => new Set(quest.saved || []), [quest.saved]);
  const [skipped, setSkipped] = useDeviceList(SKIPPED_KEY);

  const deck = useMemo(
    () => jobs.filter((j) => !skipped.includes(j.key) && !savedSet.has(j.key)),
    [jobs, skipped, savedSet]
  );
  const current = deck[0];
  const reviewed = Math.max(0, jobs.length - deck.length);
  const pct = jobs.length ? Math.round((reviewed / jobs.length) * 100) : 0;

  const skip = () => {
    if (!current) return;
    setSkipped((prev) => [...prev.slice(-199), current.key]);
  };

  const save = () => {
    if (!current) return;
    toggleSave(current);
  };

  const reset = () => setSkipped([]);

  const startSwipe = (event) => {
    const touch = event.touches[0];
    touchStart.current = touch ? { x: touch.clientX, y: touch.clientY } : null;
  };
  const endSwipe = (event) => {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    event.preventDefault();
    if (dx > 0) save(); else skip();
  };

  if (!jobs.length) {
    return (
      <div className="rounded-3xl bg-white border border-[#0F3D2E]/10 p-6 text-center">
        <p className="font-extrabold text-[#0F3D2E]">No jobs are loaded yet.</p>
        <p className="text-sm text-[#3B4A44] mt-1">Switch to Browse once the board has loaded.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-2">
        <p className="text-sm font-extrabold text-[#0F3D2E]">Swipe deck · {reviewed} of {jobs.length} reviewed</p>
        <span className="text-xs font-bold text-[#3B4A44]/70">{deck.length} left</span>
      </div>
      <div className="h-2.5 bg-white rounded-full overflow-hidden border border-[#0F3D2E]/10 mb-4">
        <div className="h-full bg-gradient-to-r from-[#2E9E5B] to-[#FFB81C] rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>

      {!current ? (
        <div className="rounded-3xl bg-[#0F3D2E] text-white p-6 sm:p-8 text-center relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-[#FFB81C]/20 blur-2xl" />
          <Sparkles className="w-10 h-10 text-[#FFB81C] mx-auto mb-2" />
          <h3 className="font-display text-2xl font-extrabold">Deck cleared.</h3>
          <p className="text-white/75 text-sm mt-1">
            You reviewed {reviewed} job{reviewed === 1 ? '' : 's'} and saved {savedSet.size} on this device. New jobs will appear here after the next daily refresh.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            <button onClick={() => onBrowse?.({ savedOnly: true })} className="rounded-full bg-[#FFB81C] text-[#1a1a1a] font-extrabold px-5 py-2.5 text-sm">
              See my saved jobs
            </button>
            <button onClick={reset} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/20 text-white font-bold px-5 py-2.5 text-sm">
              <RotateCcw className="w-4 h-4" /> Reset skipped
            </button>
          </div>
        </div>
      ) : (
        <article key={current.key} onTouchStart={startSwipe} onTouchEnd={endSwipe} onTouchCancel={() => { touchStart.current = null; }} style={{ touchAction: 'pan-y' }} className="rounded-3xl bg-white border-2 border-[#0F3D2E]/10 shadow-xl shadow-[#0F3D2E]/5 overflow-hidden animate-fade-up">
          <div className="bg-[#0F3D2E] text-white px-5 py-4 flex items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {current.isNew && <span className="text-[10px] font-extrabold uppercase tracking-wide bg-[#FFB81C] text-[#1a1a1a] px-2 py-1 rounded-md">New</span>}
              {current.daysLeft !== null && current.daysLeft <= 7 && (
                <span className="text-[10px] font-extrabold uppercase tracking-wide bg-[#FFE9E3] text-[#B42318] px-2 py-1 rounded-md">
                  {current.daysLeft === 0 ? 'Closes today' : `Closes in ${current.daysLeft}d`}
                </span>
              )}
              {current.category && <span className="text-[10px] font-extrabold uppercase tracking-wide bg-white/10 text-white/80 px-2 py-1 rounded-md">{current.category}</span>}
            </div>
            <span className="text-[11px] font-bold text-white/55 shrink-0">{sourceShort(current.source)}</span>
          </div>

          <div className="p-5 sm:p-6">
            <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F3D2E] leading-tight">{current.title}</h3>
            <p className="mt-2 font-bold text-[#0F3D2E] flex items-center gap-2"><Building2 className="w-4 h-4 text-[#0F3D2E]/60" /> {current.employer}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#3B4A44] mt-2">
              {current.area && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {current.area}</span>}
              {current.published && <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {timeAgo(current.published)}</span>}
            </div>

            {current.description && <p className="text-sm text-[#3B4A44] leading-relaxed mt-3 line-clamp-4">{current.description}</p>}

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {current.pay && <span className="font-extrabold text-[#0F3D2E]">{current.pay}{current.payPeriod ? ` ${current.payPeriod}` : ''}</span>}
              {current.closing && <span className="text-[#3B4A44]">Closes {formatDay(current.closing)}</span>}
              {current.ref && <span className="text-[#3B4A44]/70">Ref {current.ref}</span>}
            </div>

            <p className="text-xs text-[#3B4A44]/65 mt-3">
              Source: <strong>{current.source}</strong>{current.sourceLabel ? ` · ${current.sourceLabel}` : ''}
            </p>

            <div className="grid grid-cols-2 gap-2.5 mt-5">
              <button
                onClick={skip}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#0F3D2E]/15 hover:border-[#0F3D2E] text-[#0F3D2E] font-extrabold py-3.5"
              >
                <X className="w-5 h-5" /> Not for me
              </button>
              <button
                onClick={save}
                aria-pressed={savedSet.has(current.key)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FFB81C] hover:bg-[#ffc94a] text-[#1a1a1a] font-extrabold py-3.5"
              >
                {savedSet.has(current.key) ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
                Save job <span className="text-[11px] opacity-70">+2 XP</span>
              </button>
            </div>
            {applyHref(current) && (
              <a
                href={applyHref(current)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2.5 w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0F3D2E] hover:bg-[#0A2E22] text-white font-extrabold py-3.5"
              >
                Apply on {sourceShort(current.source)} <ExternalLink className="w-4 h-4" />
              </a>
            )}
            <p className="text-[11px] text-center text-[#3B4A44]/60 mt-3">Swipe left to skip or right to save, or use the buttons. Your choices stay on this device. Check the advert before applying.</p>
          </div>
        </article>
      )}
    </div>
  );
};

export default JobSwipe;

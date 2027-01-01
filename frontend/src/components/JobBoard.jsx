import React, { useEffect, useMemo, useState } from 'react';
import {
  Search, MapPin, Clock, ExternalLink, Bookmark, BookmarkCheck, CheckCircle2, Share2,
  SlidersHorizontal, X, Briefcase, Wifi, ChevronDown, Building2, Send, Flame,
} from 'lucide-react';
import { useQuest, toggleSave, logApplication } from '../lib/quest';
import { applyHref, sourceHref, sourceShort, timeAgo, formatDay, EMPLOYER_FORM_URL } from '../lib/jobs';

const PAGE_SIZE = 8;

const chip = (active) =>
  `shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold border transition-all ${
    active
      ? 'bg-[#0F3D2E] text-white border-[#0F3D2E] shadow-md shadow-[#0F3D2E]/20'
      : 'bg-white text-[#0F3D2E] border-[#0F3D2E]/15 hover:border-[#FFB81C] hover:bg-[#FFF8E7]'
  }`;

function Badge({ children, tone = 'green' }) {
  const tones = {
    green: 'bg-[#E7F3EC] text-[#0F3D2E]',
    gold: 'bg-[#FFB81C] text-[#1a1a1a]',
    red: 'bg-[#FFE9E3] text-[#B42318]',
    blue: 'bg-[#E8F0FE] text-[#1D4ED8]',
    gray: 'bg-gray-100 text-gray-700',
  };
  return <span className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide px-2 py-1 rounded-md ${tones[tone]}`}>{children}</span>;
}

const JobBoard = ({ jobs = [], state = 'ready', meta = null, onReload }) => {
  const quest = useQuest();
  const savedSet = useMemo(() => new Set(quest.saved || []), [quest.saved]);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [area, setArea] = useState('All');
  const [source, setSource] = useState('All');
  const [closingSoon, setClosingSoon] = useState(false);
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [sort, setSort] = useState('newest');
  const [showFilters, setShowFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [justLogged, setJustLogged] = useState({});

  // Home search and quick cards send searches and filters here.
  useEffect(() => {
    const handler = (e) => {
      const q = e?.detail?.query || '';
      setQuery(q);
      setCategory('All');
      setArea('All');
      setSource('All');
      setClosingSoon(false);
      setRemoteOnly(false);
      setSavedOnly(false);
      setVisibleCount(PAGE_SIZE);
    };
    const filterHandler = (e) => {
      const d = e?.detail || {};
      if (typeof d.query === 'string') setQuery(d.query);
      if (d.clearFilters) {
        setQuery('');
        setCategory('All');
        setArea('All');
        setSource('All');
        setClosingSoon(false);
        setRemoteOnly(false);
        setSavedOnly(false);
      }
      if (d.closingSoon) setClosingSoon(true);
      if (d.savedOnly) setSavedOnly(true);
      if (d.remoteOnly) setRemoteOnly(true);
      setVisibleCount(PAGE_SIZE);
    };
    window.addEventListener('sya:jobsearch', handler);
    window.addEventListener('sya:jobfilter', filterHandler);
    return () => {
      window.removeEventListener('sya:jobsearch', handler);
      window.removeEventListener('sya:jobfilter', filterHandler);
    };
  }, []);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, category, area, source, closingSoon, remoteOnly, savedOnly, sort]);

  const categories = useMemo(() => {
    const counts = {};
    jobs.forEach((j) => {
      const c = j.category || 'Other';
      counts[c] = (counts[c] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [jobs]);

  const areas = useMemo(() => Array.from(new Set(jobs.map((j) => j.area).filter(Boolean))).sort(), [jobs]);
  const sources = useMemo(() => Array.from(new Set(jobs.map((j) => j.source).filter(Boolean))).sort(), [jobs]);

  const activeFilters = [category !== 'All', area !== 'All', source !== 'All', closingSoon, remoteOnly, savedOnly].filter(Boolean).length;

  const clearFilters = () => {
    setQuery('');
    setCategory('All');
    setArea('All');
    setSource('All');
    setClosingSoon(false);
    setRemoteOnly(false);
    setSavedOnly(false);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = jobs.filter((j) => {
      if (category !== 'All' && (j.category || 'Other') !== category) return false;
      if (area !== 'All' && j.area !== area) return false;
      if (source !== 'All' && j.source !== source) return false;
      if (closingSoon && !(j.daysLeft !== null && j.daysLeft <= 7)) return false;
      if (remoteOnly && !j.remote) return false;
      if (savedOnly && !savedSet.has(j.key)) return false;
      if (!q) return true;
      const haystack = [j.title, j.employer, j.area, j.description, j.requirements, j.category, j.ref, j.source, j.type]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return q.split(/\s+/).every((word) => haystack.includes(word));
    });

    const sorted = [...list];
    if (sort === 'closing') {
      sorted.sort((a, b) => String(a.closing || '9999').localeCompare(String(b.closing || '9999')));
    } else if (sort === 'az') {
      sorted.sort((a, b) => String(a.title).localeCompare(String(b.title)));
    } else if (sort === 'newest') {
      sorted.sort((a, b) => {
        const pd = String(b.published || '').localeCompare(String(a.published || ''));
        if (pd !== 0) return pd;
        return String(a.closing || '9999').localeCompare(String(b.closing || '9999'));
      });
    }
    return sorted;
  }, [jobs, query, category, area, source, closingSoon, remoteOnly, savedOnly, sort, savedSet]);

  const visible = filtered.slice(0, visibleCount);
  const searchTerms = encodeURIComponent(query.trim());

  const handleSave = (job) => {
    toggleSave(job);
  };

  const handleApplied = (job) => {
    logApplication({ title: job.title, employer: job.employer, link: applyHref(job) });
    setJustLogged((prev) => ({ ...prev, [job.key]: true }));
  };

  const handleShare = (job) => {
    const url = applyHref(job);
    const text = `${job.title} at ${job.employer}${job.area ? ' (' + job.area + ')' : ''}${url ? ' — apply here: ' + url : ''}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div>
      {/* Search + filter toggle */}
      <div className="flex flex-col sm:flex-row gap-2.5 mb-4">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-[#0F3D2E]/50 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search jobs, e.g. meter reader, admin, Durban, government..."
            aria-label="Search jobs"
            className="w-full pl-11 pr-4 py-3.5 rounded-2xl border-2 border-[#0F3D2E]/15 bg-white focus:border-[#0F3D2E] outline-none text-[15px] shadow-sm"
          />
          {query && (
            <button onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-gray-100">
              <X className="w-4 h-4 text-gray-500" />
            </button>
          )}
        </div>
        <button
          onClick={() => setShowFilters((v) => !v)}
          className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl border-2 border-[#0F3D2E]/15 bg-white font-bold text-[#0F3D2E] hover:border-[#FFB81C] transition-colors"
          aria-expanded={showFilters}
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters
          {activeFilters > 0 && <span className="bg-[#FFB81C] text-[#1a1a1a] text-xs font-extrabold rounded-full w-5 h-5 inline-flex items-center justify-center">{activeFilters}</span>}
          <ChevronDown className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-4 text-sm text-gray-600">
        <span>Search more jobs on:</span>
        <a href={`https://www.linkedin.com/jobs/search/?keywords=${searchTerms}&location=South%20Africa`} target="_blank" rel="noopener noreferrer" className="font-bold text-[#0F3D2E] underline underline-offset-2">LinkedIn ↗</a>
        <a href={`https://za.indeed.com/jobs?q=${searchTerms}&l=South+Africa`} target="_blank" rel="noopener noreferrer" className="font-bold text-[#0F3D2E] underline underline-offset-2">Indeed ↗</a>
        <span className="text-xs">These links search those sites; their listings are not included here.</span>
      </div>

      {/* Category chips */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-3 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button className={chip(category === 'All')} onClick={() => setCategory('All')}>
          All jobs <span className="opacity-70">{jobs.length}</span>
        </button>
        {categories.map(([c, n]) => (
          <button key={c} className={chip(category === c)} onClick={() => setCategory(c)}>
            {c} <span className="opacity-70">{n}</span>
          </button>
        ))}
        <button className={chip(savedOnly)} onClick={() => setSavedOnly((v) => !v)}>
          <Bookmark className="w-3.5 h-3.5" /> Saved {savedSet.size > 0 ? savedSet.size : ''}
        </button>
      </div>

      {/* Filters panel */}
      {showFilters && (
        <div className="bg-[#FFF8E7] border border-[#FFB81C]/40 rounded-2xl p-4 mb-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
          <label className="flex flex-col gap-1 col-span-2 sm:col-span-1">
            <span className="font-semibold text-[#0F3D2E]">Area</span>
            <select value={area} onChange={(e) => setArea(e.target.value)} className="rounded-lg border-2 border-[#0F3D2E]/10 px-3 py-2.5 bg-white outline-none focus:border-[#0F3D2E]">
              <option value="All">All areas</option>
              {areas.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-[#0F3D2E]">Source</span>
            <select value={source} onChange={(e) => setSource(e.target.value)} className="rounded-lg border-2 border-[#0F3D2E]/10 px-3 py-2.5 bg-white outline-none focus:border-[#0F3D2E]">
              <option value="All">All sources</option>
              {sources.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-[#0F3D2E]">Sort by</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-lg border-2 border-[#0F3D2E]/10 px-3 py-2.5 bg-white outline-none focus:border-[#0F3D2E]">
              <option value="newest">Newest first</option>
              <option value="closing">Closing soonest</option>
              <option value="az">A – Z</option>
            </select>
          </label>
          <label className="flex items-center gap-2 pt-1 cursor-pointer">
            <input type="checkbox" checked={closingSoon} onChange={(e) => setClosingSoon(e.target.checked)} className="w-5 h-5 accent-[#0F3D2E]" />
            <span className="font-semibold text-[#0F3D2E]">Closing in 7 days <span className="font-normal text-[#3B4A44]/70">(where a closing date is listed)</span></span>
          </label>
          <label className="flex items-center gap-2 pt-1 cursor-pointer">
            <input type="checkbox" checked={remoteOnly} onChange={(e) => setRemoteOnly(e.target.checked)} className="w-5 h-5 accent-[#0F3D2E]" />
            <span className="font-semibold text-[#0F3D2E]">Remote only</span>
          </label>
          <label className="flex items-center gap-2 pt-1 cursor-pointer">
            <input type="checkbox" checked={savedOnly} onChange={(e) => setSavedOnly(e.target.checked)} className="w-5 h-5 accent-[#0F3D2E]" />
            <span className="font-semibold text-[#0F3D2E]">Saved jobs only</span>
          </label>
          {activeFilters > 0 && (
            <button onClick={clearFilters} className="col-span-2 sm:col-span-3 text-sm font-bold text-[#B42318] underline underline-offset-2 text-left">
              Clear all filters
            </button>
          )}
        </div>
      )}

      {/* Result count */}
      {state !== 'loading' && (
        <p className="text-sm text-gray-600 mb-4">
          Showing <strong className="text-[#0F3D2E]">{visible.length}</strong> of <strong className="text-[#0F3D2E]">{filtered.length}</strong> open job{filtered.length === 1 ? '' : 's'}
          {filtered.length !== jobs.length && <> (from {jobs.length} live)</>}
          {meta?.feedOk && (
            <span className="text-gray-500"> · includes listings from external sources</span>
          )}
        </p>
      )}

      {/* Loading skeletons */}
      {state === 'loading' && (
        <div className="grid md:grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl border border-gray-200 p-5 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
              <div className="h-6 bg-gray-200 rounded w-3/4 mb-3" />
              <div className="h-4 bg-gray-100 rounded w-1/2 mb-2" />
              <div className="h-4 bg-gray-100 rounded w-full mb-2" />
              <div className="h-10 bg-gray-200 rounded-full w-32 mt-4" />
            </div>
          ))}
        </div>
      )}

      {/* Error */}
      {state === 'error' && (
        <div className="text-center bg-white rounded-2xl border border-gray-200 p-8">
          <p className="text-gray-700 font-semibold mb-3">The jobs list did not load. Check your connection and try again.</p>
          {onReload && (
            <button onClick={onReload} className="bg-[#0F3D2E] text-white font-bold px-6 py-3 rounded-full">Try again</button>
          )}
        </div>
      )}

      {/* Empty: no jobs at all */}
      {state === 'ready' && jobs.length === 0 && (
        <div className="text-center bg-white rounded-2xl border border-dashed border-[#0F3D2E]/30 p-8">
          <Briefcase className="w-12 h-12 text-[#0F3D2E] mx-auto mb-3" />
          <h3 className="text-xl font-extrabold text-[#0F3D2E] mb-2">No open jobs listed right now</h3>
          <p className="text-gray-600 max-w-xl mx-auto mb-5">
            Approved jobs are added to the board as they become available.
            In the meantime, search the big boards directly:
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {[
              ['LinkedIn', 'https://www.linkedin.com/jobs/search/?location=South%20Africa'],
              ['Indeed', 'https://za.indeed.com/'],
              ['PNet', 'https://www.pnet.co.za/'],
              ['CareerJunction', 'https://www.careerjunction.co.za/'],
              ['Careers24', 'https://www.careers24.com/'],
            ].map(([name, href]) => (
              <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full border-2 border-[#0F3D2E]/20 px-4 py-2 text-sm font-bold text-[#0F3D2E] hover:border-[#FFB81C]">
                {name} <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Empty: filters hide everything */}
      {state === 'ready' && jobs.length > 0 && filtered.length === 0 && (
        <div className="text-center bg-white rounded-2xl border border-gray-200 p-8">
          <p className="text-lg font-bold text-[#0F3D2E] mb-2">No jobs match those filters</p>
          <p className="text-gray-600 mb-4">Try a different word or clear the filters to see all {jobs.length} live jobs.</p>
          <button onClick={clearFilters} className="bg-[#0F3D2E] hover:bg-[#0A2E22] text-white font-bold px-6 py-3 rounded-full">Clear filters</button>
        </div>
      )}

      {/* Job cards */}
      {visible.length > 0 && (
        <div className="grid md:grid-cols-2 gap-4">
          {visible.map((job) => {
            const href = applyHref(job);
            const src = sourceHref(job);
            const showSourceLink = src && src !== href;
            const saved = savedSet.has(job.key);
            const closingToday = job.daysLeft === 0;
            const closingSoonBadge = job.daysLeft !== null && job.daysLeft <= 7;
            const logged = justLogged[job.key] || (quest.applications || []).some((a) => a.link === href && href);
            return (
              <article
                key={job.key}
                className={`group relative bg-white rounded-2xl border p-5 flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#0F3D2E]/10 ${
                  saved ? 'border-[#FFB81C] ring-2 ring-[#FFB81C]/30' : 'border-[#0F3D2E]/10'
                }`}
              >
                <div className="flex flex-wrap items-center gap-1.5 mb-2 pr-10">
                  {job.isNew && <Badge tone="gold"><Flame className="w-3 h-3" /> New</Badge>}
                  {closingSoonBadge && (
                    <Badge tone="red"><Clock className="w-3 h-3" /> {closingToday ? 'Closes today' : `Closes in ${job.daysLeft} day${job.daysLeft === 1 ? '' : 's'}`}</Badge>
                  )}
                  {job.remote && <Badge tone="blue"><Wifi className="w-3 h-3" /> Remote</Badge>}
                  {job.type && <Badge tone="gray">{job.type}</Badge>}
                </div>

                <button
                  onClick={() => handleSave(job)}
                  aria-label={saved ? 'Remove from saved jobs' : 'Save this job'}
                  aria-pressed={saved}
                  className={`absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                    saved ? 'bg-[#FFB81C] text-[#1a1a1a]' : 'bg-gray-50 text-gray-500 hover:bg-[#FFF8E7] hover:text-[#0F3D2E]'
                  }`}
                >
                  {saved ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
                </button>

                <h3 className="text-lg font-extrabold leading-snug text-[#0F3D2E] mb-1">{job.title}</h3>
                <p className="text-gray-800 font-semibold flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-[#0F3D2E]/60 shrink-0" /> {job.employer}
                </p>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-gray-500 mt-1.5">
                  {job.area && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{job.area}</span>}
                  {job.published && <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{timeAgo(job.published)}</span>}
                </div>

                {job.description && <p className="text-gray-600 text-sm mt-2.5 leading-relaxed line-clamp-3">{job.description}</p>}

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {job.pay && (
                    <span className="font-bold text-[#0F3D2E]">
                      {job.pay}{job.payPeriod ? ' ' + job.payPeriod : ''}
                      {job.estimated && <span className="font-normal text-gray-500"> (estimated)</span>}
                    </span>
                  )}
                  {job.closing && <span className="text-gray-600">Closes {formatDay(job.closing)}</span>}
                  {job.ref && <span className="text-gray-500">Ref {job.ref}</span>}
                </div>

                <div className="mt-3 pt-3 border-t border-dashed border-gray-200 flex items-center gap-2 text-xs text-gray-500">
                  <span className="inline-block w-2 h-2 rounded-full bg-[#2E9E5B]" />
                  <span>Source: <strong className="text-gray-700">{job.source}</strong>{job.sourceLabel ? ` · ${job.sourceLabel}` : ''}</span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 bg-[#FFB81C] hover:bg-[#f0a900] text-[#1a1a1a] font-extrabold px-4 py-2.5 rounded-xl text-sm shadow-sm transition-colors"
                    >
                      Apply on {sourceShort(job.source)} <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  {showSourceLink && (
                    <a
                      href={src}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 border-2 border-[#0F3D2E]/15 hover:border-[#0F3D2E] text-[#0F3D2E] font-bold px-3.5 py-2 rounded-xl text-sm"
                    >
                      View advert <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    onClick={() => handleApplied(job)}
                    disabled={logged}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold border-2 transition-colors ${
                      logged
                        ? 'bg-[#E7F3EC] border-[#2E9E5B] text-[#0F3D2E] cursor-default'
                        : 'border-[#0F3D2E]/15 text-[#0F3D2E] hover:border-[#2E9E5B] hover:bg-[#E7F3EC]'
                    }`}
                  >
                    {logged ? <CheckCircle2 className="w-4 h-4 text-[#2E9E5B]" /> : <Send className="w-4 h-4" />}
                    {logged ? 'Logged' : 'I applied'}
                  </button>
                  <button
                    onClick={() => handleShare(job)}
                    aria-label={`Share ${job.title} on WhatsApp`}
                    className="ml-auto w-9 h-9 rounded-full flex items-center justify-center text-[#0F3D2E] hover:bg-[#E7F3EC]"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Load more */}
      {visibleCount < filtered.length && (
        <div className="text-center mt-6">
          <button
            onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            className="inline-flex items-center gap-2 bg-white border-2 border-[#0F3D2E] text-[#0F3D2E] hover:bg-[#0F3D2E] hover:text-white font-extrabold px-7 py-3 rounded-full transition-colors"
          >
            Show more jobs <span className="opacity-70">({filtered.length - visibleCount} left)</span>
          </button>
        </div>
      )}

      {/* Hiring? */}
      <div className="mt-8 text-center bg-[#0F3D2E] text-white rounded-3xl p-6 relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-[#FFB81C]/20 blur-2xl" />
        <p className="text-lg font-extrabold mb-1 relative">Are you hiring?</p>
        <p className="text-white/80 text-sm mb-4 relative">Post your vacancy free. Every post is checked by a person before it goes live.</p>
        <a
          href={EMPLOYER_FORM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="relative inline-block bg-[#FFB81C] hover:bg-[#f0a900] text-[#1a1a1a] font-extrabold px-6 py-3 rounded-full"
        >
          Post a job (free)
        </a>
      </div>
    </div>
  );
};

export default JobBoard;

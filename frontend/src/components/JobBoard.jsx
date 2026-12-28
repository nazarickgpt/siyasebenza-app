import React, { useEffect, useMemo, useState } from 'react';
import { Briefcase, MapPin, Clock, ExternalLink, Search } from 'lucide-react';

// Public feed of approved jobs only (MotherBox's separate public sheet; no employer contact details).
// Leave empty to fall back to the static data/jobs.json file bundled with the site.
const SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/1ziAQ_18Suqk3EcTqWY3mU-ZNxovJB4yf74YCKemtQI4/gviz/tq?tqx=out:csv&sheet=Approved%20to%20publish';
const LOCAL_JOBS_URL = 'data/jobs.json';

const EMPLOYER_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLScT2odS-XLZtMrwLgdyAdQTJTYvXIGx9730uYq9i0ylgBH4xg/viewform';

function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else { inQuotes = false; }
      } else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim() !== ''));
}

function rowsToJobs(rows) {
  if (!rows.length) return [];
  const headers = rows[0].map(h => h.trim().toLowerCase());
  const idx = (names) => headers.findIndex(h => names.some(n => h === n || h.includes(n)));
  const map = {
    title: idx(['job title', 'title', 'position']),
    employer: idx(['employer', 'company', 'business']),
    type: idx(['job type', 'type']),
    area: idx(['area', 'location']),
    description: idx(['description']),
    requirements: idx(['requirements']),
    pay: idx(['salary', 'pay']),
    payPeriod: idx(['pay period', 'period']),
    closing: idx(['closing date', 'closing']),
    link: idx(['source link', 'source', 'link']),
    apply: idx(['apply via', 'apply', 'where to apply']),
    published: idx(['published date', 'published']),
    estimated: idx(['salary-estimated', 'estimated']),
  };
  const get = (r, k) => (map[k] >= 0 && r[map[k]] != null ? String(r[map[k]]).trim() : '');
  return rows.slice(1).map(r => ({
    title: get(r, 'title'),
    employer: get(r, 'employer'),
    type: get(r, 'type'),
    area: get(r, 'area'),
    description: get(r, 'description'),
    requirements: get(r, 'requirements'),
    pay: get(r, 'pay'),
    payPeriod: get(r, 'payPeriod'),
    closing: get(r, 'closing'),
    link: get(r, 'link'),
    apply: get(r, 'apply'),
    published: get(r, 'published'),
    estimated: ['yes', 'true', '1', 'y'].includes(get(r, 'estimated').toLowerCase()),
  })).filter(j => j.title && j.employer);
}

function parseDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

function isOpen(job, today) {
  const closing = parseDate(job.closing);
  if (!closing) return true; // no closing date given: keep, but show "Rolling"
  closing.setHours(23, 59, 59, 999);
  return closing >= today;
}

const JobBoard = () => {
  const [jobs, setJobs] = useState([]);
  const [state, setState] = useState('loading'); // loading | ready | error
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('All');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        let rows = null;
        if (SHEET_CSV_URL) {
          const res = await fetch(SHEET_CSV_URL, { cache: 'no-store' });
          if (res.ok) rows = parseCSV(await res.text());
        }
        if (!rows) {
          const res = await fetch(LOCAL_JOBS_URL, { cache: 'no-store' });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data)) {
              if (!cancelled) { setJobs(data); setState('ready'); }
              return;
            }
            rows = data.rows || null;
          }
        }
        if (!cancelled) { setJobs(rows ? rowsToJobs(rows) : []); setState('ready'); }
      } catch (err) {
        if (!cancelled) { setJobs([]); setState('error'); }
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const today = useMemo(() => new Date(), []);
  const openJobs = useMemo(() => jobs.filter(j => isOpen(j, today)), [jobs, today]);
  const areas = useMemo(() => {
    const set = new Set(openJobs.map(j => j.area).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [openJobs]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return openJobs.filter(j => {
      const matchArea = area === 'All' || j.area === area;
      const matchQ = !q || [j.title, j.employer, j.area, j.description].join(' ').toLowerCase().includes(q);
      return matchArea && matchQ;
    });
  }, [openJobs, query, area]);

  return (
    <div>
      <div className="flex flex-col md:flex-row gap-3 mb-8">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search jobs, e.g. security, retail, admin..."
            className="w-full pl-10 pr-4 py-3 rounded-lg border-2 border-gray-200 focus:border-[#2C5F2D] outline-none"
          />
        </div>
        <select
          value={area}
          onChange={(e) => setArea(e.target.value)}
          className="px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-[#2C5F2D] outline-none bg-white"
        >
          {areas.map(a => <option key={a} value={a}>{a === 'All' ? 'All areas' : a}</option>)}
        </select>
      </div>

      {state === 'loading' && (
        <p className="text-center text-gray-500 py-10">Loading jobs...</p>
      )}

      {state !== 'loading' && visible.length === 0 && (
        <div className="text-center bg-white rounded-xl border border-gray-200 p-10">
          <Briefcase className="w-12 h-12 text-[#2C5F2D] mx-auto mb-3" />
          <h3 className="text-xl font-bold text-[#2C5F2D] mb-2">No open jobs listed right now</h3>
          <p className="text-gray-600 max-w-xl mx-auto">
            New jobs are added as they are checked and approved. Want us to alert you when something
            matching your skills comes up? Message us on WhatsApp.
          </p>
          <a
            href="https://wa.me/27653670112?text=Hi%20Siyasebenza%2C%20please%20alert%20me%20about%20jobs"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block mt-5 bg-[#2C5F2D] hover:bg-[#234d24] text-white font-bold px-6 py-3 rounded-full"
          >
            Notify me on WhatsApp
          </a>
        </div>
      )}

      {visible.length > 0 && (
        <div className="grid md:grid-cols-2 gap-6">
          {visible.map((job, i) => {
            const applyHref = job.apply && /^https?:\/\//i.test(job.apply) ? job.apply : (job.link || '');
            return (
              <div key={i} className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow flex flex-col">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="text-lg font-bold text-[#2C5F2D]">{job.title}</h3>
                  {job.type && <span className="text-xs font-semibold bg-[#e8f5e9] text-[#2C5F2D] px-2 py-1 rounded whitespace-nowrap">{job.type}</span>}
                </div>
                <p className="text-gray-800 font-semibold">{job.employer}</p>
                <div className="flex flex-wrap gap-3 text-sm text-gray-500 mt-2 mb-3">
                  {job.area && <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{job.area}</span>}
                  {job.closing && <span className="flex items-center gap-1"><Clock className="w-4 h-4" />Closes {job.closing}</span>}
                </div>
                {job.description && <p className="text-gray-600 text-sm mb-3">{job.description}</p>}
                {job.pay && (
                  <p className="text-sm font-semibold text-gray-800 mb-3">
                    {job.pay}{job.payPeriod ? ' ' + job.payPeriod : ''}
                    {job.estimated && <span className="font-normal text-gray-500"> (estimated)</span>}
                  </p>
                )}
                <div className="mt-auto flex flex-wrap gap-3 items-center">
                  {applyHref && (
                    <a href={applyHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 bg-[#FFB81C] hover:bg-[#e5a519] text-[#1a1a1a] font-bold px-4 py-2 rounded-lg text-sm">
                      Apply <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <a
                    href={`https://wa.me/27653670112?text=${encodeURIComponent('Hi Siyasebenza, I saw the ' + job.title + ' job at ' + job.employer + ' on your site and I need help applying.')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-semibold text-[#2C5F2D] hover:underline"
                  >
                    Need help applying? WhatsApp us
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-10 text-center bg-white rounded-xl border border-dashed border-[#2C5F2D]/40 p-6">
        <p className="text-gray-700 font-semibold mb-1">Are you hiring?</p>
        <p className="text-gray-600 text-sm mb-4">Post your vacancy free. Every post is checked before it goes live.</p>
        <a
          href={EMPLOYER_FORM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block bg-[#2C5F2D] hover:bg-[#234d24] text-white font-bold px-6 py-3 rounded-full"
        >
          Post a job (free)
        </a>
      </div>
    </div>
  );
};

export default JobBoard;

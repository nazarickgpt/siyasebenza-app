import { useCallback, useEffect, useState } from 'react';

// Approved vacancies come live from MotherBox's public "Approved to publish" sheet.
// The daily refresh script (scripts/refresh-jobs.mjs) writes data/jobs.json from official
// public feeds (eThekwini Municipality, KZN Government e-Recruitment, Remotive).
export const SHEET_CSV_URL =
  'https://docs.google.com/spreadsheets/d/1ziAQ_18Suqk3EcTqWY3mU-ZNxovJB4yf74YCKemtQI4/gviz/tq?tqx=out:csv&sheet=Approved%20to%20publish';
export const LOCAL_JOBS_URL = 'data/jobs.json';
export const LOCAL_DIGEST_URL = 'data/digest.json';

export const EMPLOYER_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSc6qAU72G-mfe3rHLfevbiGnIxKT8XdffaP1SyQ90XE2n4fKw/viewform';

const SOURCE_BY_HOST = [
  ['linkedin.com', 'LinkedIn'],
  ['indeed.com', 'Indeed'],
  ['pnet.co.za', 'PNet'],
  ['careerjunction.co.za', 'CareerJunction'],
  ['careers24.com', 'Careers24'],
  ['gov.za', 'Government'],
  ['oraclecloud.com', 'eThekwini Municipality'],
  ['eservices.gov.za', 'KZN Government e-Recruitment'],
  ['remotive.com', 'Remotive'],
];

function safeHttpsUrl(value) {
  try {
    const url = new URL(String(value || '').trim());
    if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) return '';
    return url.href;
  } catch (err) {
    return '';
  }
}

export function hostName(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch (err) {
    return '';
  }
}

export function sourceFor(job) {
  if (job.source) return job.source;
  const url = safeHttpsUrl(job.link) || safeHttpsUrl(job.apply);
  const host = hostName(url).toLowerCase();
  for (const [domain, label] of SOURCE_BY_HOST) {
    if (host === domain || host.endsWith(`.${domain}`)) return label;
  }
  return host || 'Original listing';
}

export function sourceShort(label) {
  if (!label) return 'source';
  if (/eThekwini/i.test(label)) return 'eThekwini';
  if (/KZN Government/i.test(label)) return 'KZN portal';
  if (/Remotive/i.test(label)) return 'Remotive';
  if (/Siyasebenza/i.test(label)) return 'Siyasebenza';
  return label.replace(/\s+(Municipality|e-Recruitment)$/i, '');
}

export function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch !== '\r') cell += ch;
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export function rowsToJobs(rows) {
  if (!rows.length) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const idx = (names) => headers.findIndex((h) => names.some((n) => h === n || h.includes(n)));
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
  return rows
    .slice(1)
    .map((r) => ({
      id: '',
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
      sourceId: 'sheet',
      source: 'Siyasebenza approved',
      sourceLabel: 'Checked by Siyasebenza before publishing',
      remote: /remote|work from home|work from anywhere/i.test(`${get(r, 'area')} ${get(r, 'type')}`),
    }))
    .map((j) => ({ ...j, link: safeHttpsUrl(j.link), apply: safeHttpsUrl(j.apply) }))
    .filter((j) => j.title && j.employer && j.link);
}

function dateParts(value) {
  if (!value) return null;
  const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    const parts = { y: +m[1], m: +m[2], d: +m[3] };
    const check = new Date(Date.UTC(parts.y, parts.m - 1, parts.d));
    return check.getUTCFullYear() === parts.y && check.getUTCMonth() + 1 === parts.m && check.getUTCDate() === parts.d
      ? parts
      : null;
  }
  const d = new Date(value);
  if (isNaN(d.getTime())) return null;
  return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
}

function sastDay(value) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg' }).format(value);
}

/** End of the closing day in South African time (a job closing today stays open all day). */
export function closingEnd(job) {
  const p = dateParts(job.closing);
  if (!p) return null;
  return new Date(Date.UTC(p.y, p.m - 1, p.d, 21, 59, 59, 999));
}

export function isOpen(job, now = new Date()) {
  const end = closingEnd(job);
  if (job.closing && !end) return false;
  return !end || end >= now;
}

export function daysLeft(job, now = new Date()) {
  const end = closingEnd(job);
  if (!end) return null;
  return Math.ceil((end.getTime() - now.getTime()) / 86400000);
}

export function formatDay(value) {
  const p = dateParts(value);
  if (!p) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${p.d} ${months[p.m - 1]} ${p.y}`;
}

export function formatShort(value) {
  const p = dateParts(value);
  if (!p) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${p.d} ${months[p.m - 1]}`;
}

export function timeAgo(value, now = new Date()) {
  const p = dateParts(value);
  if (!p) return '';
  const then = Date.UTC(p.y, p.m - 1, p.d);
  const todayParts = dateParts(sastDay(now));
  const today = Date.UTC(todayParts.y, todayParts.m - 1, todayParts.d);
  const diff = Math.round((today - then) / 86400000);
  if (diff <= 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return `${diff} days ago`;
  if (diff < 14) return 'Last week';
  return formatShort(value);
}

export function isNewJob(job, now = new Date()) {
  const p = dateParts(job.published);
  if (!p) return false;
  const then = Date.UTC(p.y, p.m - 1, p.d);
  const todayParts = dateParts(sastDay(now));
  const today = Date.UTC(todayParts.y, todayParts.m - 1, todayParts.d);
  const ageDays = (today - then) / 86400000;
  return ageDays >= 0 && ageDays <= 3;
}

export function jobKey(job) {
  if (job.id) return String(job.id);
  if (job.link) return String(job.link).toLowerCase();
  return `${job.title}|${job.employer}`.toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Light category guess for listings that do not carry one (e.g. approved-sheet rows). */
export function guessCategory(job) {
  if (job.category) return job.category;
  const t = `${job.title || ''} ${job.description || ''}`.toLowerCase();
  const rules = [
    [/security|guard|patrol|cctv/, 'Security'],
    [/driver|code 10|code 14|truck|transport|fleet/, 'Driving & Transport'],
    [/nurse|clinical|health|pharmac|doctor|ambulance|paramedic/, 'Health'],
    [/teacher|lecturer|educator|tutor|school/, 'Education & Training'],
    [/engineer|technician|electric|plumb|artisan|mechanical|meter|water|waste|roads|civil/, 'Trades & Technical'],
    [/account|finance|creditor|debtor|bookkeep|payroll|revenue|audit|procure|supply chain/, 'Finance & Admin'],
    [/clerk|admin|secretar|committee|reception|data captur|officer|assistant|typist|records/, 'Admin & Office'],
    [/manager|director|supervisor|chief|principal/, 'Management'],
    [/cleaner|general worker|housekeep|gardener|porter|labourer|litter/, 'General Work'],
    [/retail|sales|cashier|store|shop|merchandis/, 'Retail & Sales'],
    [/social work|social worker|community|counsell|care worker|child/, 'Social & Community'],
    [/software|developer|data analyst|network|systems|digital|helpdesk|it support/, 'IT & Digital'],
    [/marketing|communicat|media|graphic|writer|content/, 'Marketing & Media'],
    [/human resource|training|development/, 'HR & Training'],
    [/legal|attorney|advocate|compliance/, 'Legal'],
  ];
  for (const [re, label] of rules) if (re.test(t)) return label;
  return 'Other';
}

export function normalise(job) {
  const source = sourceFor(job);
  return {
    ...job,
    key: jobKey(job),
    source,
    sourceShort: sourceShort(source),
    category: guessCategory(job),
    remote: Boolean(job.remote) || /remote|anywhere|work from home/i.test(`${job.area || ''} ${job.type || ''}`),
    isNew: isNewJob(job),
    daysLeft: daysLeft(job),
  };
}

export function applyHref(job) {
  const apply = safeHttpsUrl(job.apply);
  const link = safeHttpsUrl(job.link);
  return apply || link || '';
}

export function sourceHref(job) {
  return safeHttpsUrl(job.link);
}

/** Merge approved sheet rows with the daily refreshed feed. Approved rows come first. */
export function mergeJobs(sheetJobs, feedJobs) {
  const seen = new Set();
  const out = [];
  for (const job of [...sheetJobs, ...feedJobs]) {
    if (!job || !job.title || !job.employer) continue;
    const k = jobKey(job);
    const alt = `${job.title}|${job.employer}`.toLowerCase().replace(/\s+/g, ' ').trim();
    if (seen.has(k) || seen.has(alt)) continue;
    seen.add(k);
    seen.add(alt);
    out.push(job);
  }
  return out;
}

export async function loadJobs() {
  const meta = { sheetOk: false, sheetCount: 0, feedOk: false, feedCount: 0, feedStale: false };
  let sheetJobs = [];
  let feedJobs = [];

  const [sheetRes, feedRes, digestRes] = await Promise.allSettled([
    fetch(SHEET_CSV_URL, { cache: 'no-store' }),
    fetch(LOCAL_JOBS_URL, { cache: 'no-store' }),
    fetch(LOCAL_DIGEST_URL, { cache: 'no-store' }),
  ]);

  let digestData = null;
  if (digestRes.status === 'fulfilled' && digestRes.value.ok) {
    try {
      digestData = await digestRes.value.json();
    } catch (err) {
      /* an unverifiable feed snapshot is not trusted */
    }
  }

  if (sheetRes.status === 'fulfilled' && sheetRes.value.ok) {
    try {
      const rows = parseCSV(await sheetRes.value.text());
      sheetJobs = rowsToJobs(rows);
      meta.sheetOk = true;
      meta.sheetCount = sheetJobs.length;
    } catch (err) {
      /* keep empty */
    }
  }

  if (feedRes.status === 'fulfilled' && feedRes.value.ok) {
    try {
      const data = await feedRes.value.json();
      if (Array.isArray(data)) {
        meta.feedOk = true;
        const generatedMs = Date.parse(digestData?.generatedAt || '');
        const ageMs = Date.now() - generatedMs;
        const snapshotFresh = Number.isFinite(generatedMs) && ageMs >= 0 && ageMs <= 36 * 60 * 60 * 1000;
        meta.feedStale = !snapshotFresh;
        const sourceStatuses = new Map((Array.isArray(digestData?.sources) ? digestData.sources : []).map((s) => [s.id, s]));
        feedJobs = data.filter((j) => {
          if (!j || !j.title || !j.employer || !sourceHref(j) || !snapshotFresh) return false;
          if (j.sourceId === 'ethekwini' && /\b(?:bursar(?:y|ies)|scholarship|student(?:s)?\s+(?:relief|financial aid)|relief fund)\b/i.test(j.title)) return false;
          const status = sourceStatuses.get(j.sourceId);
          if (j.sourceId === 'kzn' && status?.secureTransport !== true) return false;
          if (!status) return true;
          return status.ok === true;
        }).map((j) => ({
          ...j,
          link: safeHttpsUrl(j.link),
          apply: safeHttpsUrl(j.apply),
          area: j.sourceId === 'remotive' && /open worldwide/i.test(j.area || '')
            ? 'Remote — confirm location eligibility in the source listing'
            : j.area,
        }));
        meta.feedCount = feedJobs.length;
      }
    } catch (err) {
      /* keep empty */
    }
  }

  const now = new Date();
  const merged = mergeJobs(sheetJobs, feedJobs)
    .filter((j) => isOpen(j, now))
    .map(normalise);

  merged.sort((a, b) => {
    const pd = String(b.published || '').localeCompare(String(a.published || ''));
    if (pd !== 0) return pd;
    return String(a.closing || '9999').localeCompare(String(b.closing || '9999'));
  });

  return { jobs: merged, meta };
}

export function useJobs() {
  const [jobs, setJobs] = useState([]);
  const [state, setState] = useState('loading');
  const [meta, setMeta] = useState({ sheetOk: false, sheetCount: 0, feedOk: false, feedCount: 0 });

  const load = useCallback(async () => {
    setState('loading');
    try {
      const result = await loadJobs();
      setJobs(result.jobs);
      setMeta(result.meta);
      setState('ready');
    } catch (err) {
      setState('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { jobs, state, meta, reload: load };
}

export function useDigest() {
  const [digest, setDigest] = useState(null);
  useEffect(() => {
    let cancelled = false;
    fetch(LOCAL_DIGEST_URL, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled) setDigest(d);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return digest;
}

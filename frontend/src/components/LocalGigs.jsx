import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, CalendarDays, CheckCircle2, Clock3, MapPin, RefreshCw,
  ShieldAlert, Users, Wallet,
} from 'lucide-react';
import { sastTodayKey } from '../lib/calendar';

// This feed is a separate public sheet containing approved public details only.
const GIGS_FEED_URL = 'https://docs.google.com/spreadsheets/d/1zH7LToOovt4QM4MX4WhvFpgOz85z9xlv4YSX1WEvkQg/gviz/tq?tqx=out:csv&gid=0';
const GIG_POST_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScW-sW8QHmN-7l1REgh0YjOPGRa8w5HRzxtzMqT1rwBvknNCA/viewform';
const SIYASEBENZA_WHATSAPP = '27653670112';

const REQUIRED_HEADERS = [
  'title', 'area', 'when', 'people', 'details', 'pay', 'poster_first_name',
  'approved_date', 'expiry_date', 'contact_confirmed',
];

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  const input = String(text || '').replace(/^\uFEFF/, '');

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (inQuotes) {
      if (char === '"' && input[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        cell += char;
      }
    } else if (char === '"' && cell.length === 0) {
      inQuotes = true;
    } else if (char === ',') {
      row.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[i + 1] === '\n') i += 1;
      row.push(cell);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }

  row.push(cell);
  if (row.some((value) => value.trim())) rows.push(row);
  if (rows.length < 2) return [];

  const headers = rows[0].map((header) => header.trim().toLowerCase());
  return rows.slice(1).map((values) => Object.fromEntries(
    headers.map((header, index) => [header, String(values[index] || '').trim()]),
  ));
}

function normalizeFeed(payload, contentType = '') {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.gigs)) return payload.gigs;
  if (typeof payload === 'string' || contentType.includes('csv')) {
    return parseCsv(typeof payload === 'string' ? payload : '');
  }
  return [];
}

function strictIsoDate(value) {
  const date = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return null;
  return date;
}

function addDays(isoDate, amount) {
  const date = new Date(`${isoDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

function isExplicitTrue(value) {
  return value === true || String(value || '').trim().toLowerCase() === 'true';
}

function normalizeGigs(rows) {
  const today = sastTodayKey();
  return rows
    .map((row, index) => {
      const approvalDate = strictIsoDate(row.approved_date);
      const suppliedExpiry = String(row.expiry_date || '').trim();
      const expiryDate = suppliedExpiry
        ? strictIsoDate(suppliedExpiry)
        : (approvalDate ? addDays(approvalDate, 7) : null);

      // An approval date is necessary to determine a safe default expiry. Invalid
      // dates are not guessed; malformed rows are left off the public screen.
      if (!approvalDate || !expiryDate || expiryDate < today) return null;
      if (!String(row.title || '').trim() || !String(row.details || '').trim()) return null;

      return {
        ...Object.fromEntries(REQUIRED_HEADERS.map((field) => [field, String(row[field] ?? '').trim()])),
        approved_date: approvalDate,
        expiry_date: expiryDate,
        contactConfirmed: isExplicitTrue(row.contact_confirmed),
        key: `${approvalDate}-${index}-${String(row.title).trim()}`,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.approved_date.localeCompare(a.approved_date));
}

function whatsappLink(message) {
  return `https://wa.me/${SIYASEBENZA_WHATSAPP}?text=${encodeURIComponent(message)}`;
}

function formatDate(value) {
  const date = strictIsoDate(value);
  if (!date) return value;
  return new Intl.DateTimeFormat('en-ZA', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00.000Z`));
}

const LocalGigs = () => {
  const [gigs, setGigs] = useState([]);
  const [status, setStatus] = useState('loading');
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadGigs = useCallback(async (signal) => {
    if (!GIGS_FEED_URL || GIGS_FEED_URL === '__GIGS_FEED_URL__') {
      setGigs([]);
      setStatus('unconfigured');
      return;
    }

    setStatus('loading');
    try {
      const response = await fetch(GIGS_FEED_URL, { cache: 'no-store', signal });
      if (!response.ok) throw new Error(`Feed request failed (${response.status})`);
      const contentType = response.headers.get('content-type') || '';
      const data = contentType.includes('json')
        ? await response.json()
        : await response.text();
      const rows = normalizeFeed(data, contentType);
      setGigs(normalizeGigs(rows));
      setLastUpdated(new Date());
      setStatus('ready');
    } catch (error) {
      if (error.name === 'AbortError') return;
      setGigs([]);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadGigs(controller.signal);
    return () => controller.abort();
  }, [loadGigs]);

  const visibleGigs = useMemo(() => gigs, [gigs]);

  const refresh = () => {
    loadGigs(undefined);
  };

  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-[#0F3D2E] p-6 sm:p-8 text-white relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-[#FFB81C]/20 blur-2xl" />
        <div className="relative">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#FFB81C] mb-2">Local • short-term • community</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">Local gigs near you</h2>
          <p className="mt-2 max-w-2xl text-sm sm:text-base text-white/85">
            Find one-off and short-term paid work shared by local people. This board is separate from company vacancies.
          </p>
          <a
            href={GIG_POST_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center justify-center rounded-full bg-[#FFB81C] px-5 py-3 font-extrabold text-[#1a1a1a] hover:bg-[#f0a900] transition-colors"
          >
            Post a gig free
          </a>
          <p className="mt-3 max-w-2xl text-xs leading-relaxed text-white/75">
            Posts are moderated before they appear. Your personal phone number is not published on this board.
          </p>
        </div>
      </section>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-extrabold text-[#0F3D2E]">Approved local gigs</h3>
          {lastUpdated && status === 'ready' && (
            <p className="text-xs text-gray-500">Last refreshed {lastUpdated.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' })}</p>
          )}
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={status === 'loading'}
          className="inline-flex items-center justify-center gap-2 self-start sm:self-auto rounded-full border-2 border-[#0F3D2E]/15 bg-white px-4 py-2.5 text-sm font-bold text-[#0F3D2E] hover:border-[#FFB81C] disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${status === 'loading' ? 'animate-spin' : ''}`} />
          {status === 'loading' ? 'Refreshing…' : 'Refresh gigs'}
        </button>
      </div>

      {status === 'loading' && (
        <div className="rounded-2xl border border-[#0F3D2E]/10 bg-white p-6 text-sm text-gray-600" role="status">
          Loading approved local gigs…
        </div>
      )}

      {status === 'error' && (
        <div className="rounded-2xl border border-[#B42318]/20 bg-white p-6 text-center" role="alert">
          <AlertTriangle className="mx-auto mb-2 h-7 w-7 text-[#B42318]" />
          <p className="font-bold text-gray-800">The local gigs list could not be loaded.</p>
          <p className="mt-1 text-sm text-gray-600">Check your connection and try refreshing.</p>
        </div>
      )}

      {(status === 'unconfigured' || (status === 'ready' && visibleGigs.length === 0)) && (
        <div className="rounded-2xl border border-dashed border-[#0F3D2E]/25 bg-white p-7 text-center">
          <MapPin className="mx-auto mb-3 h-9 w-9 text-[#0F3D2E]" />
          <h3 className="text-lg font-extrabold text-[#0F3D2E]">No approved gigs available right now</h3>
          <p className="mx-auto mt-2 max-w-xl text-sm text-gray-600">
            New gigs appear here after review. You can post a gig free using the form above; no listing is shown until it has been approved.
          </p>
        </div>
      )}

      {status === 'ready' && visibleGigs.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleGigs.map((gig) => {
            const context = `Gig: ${gig.title}${gig.area ? ` — ${gig.area}` : ''}`;
            const askMessage = `Hello Siyasebenza, I am interested in this local gig: ${context}. Please help pass my reply to the poster.`;
            const reportMessage = `Hello Siyasebenza, I would like to report this local gig for review: ${context}. Please contact me to follow up.`;
            return (
              <article key={gig.key} className="flex flex-col rounded-2xl border border-[#0F3D2E]/10 bg-white p-5 shadow-sm transition-shadow hover:shadow-lg hover:shadow-[#0F3D2E]/5">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#E7F3EC] px-2 py-1 text-[11px] font-extrabold uppercase tracking-wide text-[#0F3D2E]">Community gig</span>
                  {gig.contactConfirmed && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#E8F0FE] px-2 py-1 text-[11px] font-bold text-[#1D4ED8]" title="Contact details confirmed; this is not business verification">
                      <CheckCircle2 className="h-3 w-3" /> Contact confirmed
                    </span>
                  )}
                </div>

                <h4 className="text-xl font-extrabold leading-snug text-[#0F3D2E]">{gig.title}</h4>
                {gig.poster_first_name && <p className="mt-1 text-sm font-semibold text-gray-700">Posted by {gig.poster_first_name}</p>}

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-gray-600">
                  {gig.area && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-[#0F3D2E]/65" />{gig.area}</span>}
                  {gig.when && <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-[#0F3D2E]/65" />{gig.when}</span>}
                  {gig.people && <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-[#0F3D2E]/65" />{gig.people}</span>}
                  {gig.pay && <span className="inline-flex items-center gap-1.5 font-bold text-[#0F3D2E]"><Wallet className="h-4 w-4" />{gig.pay}</span>}
                </div>

                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-gray-700">{gig.details}</p>
                <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-gray-500">
                  <Clock3 className="h-3.5 w-3.5" /> Approved {formatDate(gig.approved_date)} · Listing expires {formatDate(gig.expiry_date)}
                </p>

                <div className="mt-4 rounded-xl border border-[#FFB81C]/50 bg-[#FFF8E7] p-3 text-sm font-extrabold text-[#573A00]">
                  <span className="inline-flex items-center gap-2"><ShieldAlert className="h-4 w-4 shrink-0" />Never pay to get a gig. The poster pays you.</span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
                  <a
                    href={whatsappLink(askMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded-xl bg-[#0F3D2E] px-4 py-2.5 text-sm font-extrabold text-white hover:bg-[#0A2E22]"
                  >
                    Reply via Siyasebenza
                  </a>
                  <a
                    href={whatsappLink(reportMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#B42318]/20 px-3.5 py-2.5 text-sm font-bold text-[#9B1C16] hover:bg-[#FFF1EF]"
                  >
                    <AlertTriangle className="h-4 w-4" /> Report
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="text-xs leading-relaxed text-gray-500">
        Listings are shared by members of the community and are not a guarantee of work. A contact-confirmed label only means contact details were explicitly confirmed; it does not mean a business or gig has been independently verified. Use the report link if anything seems unsafe.
      </p>
    </div>
  );
};

export default LocalGigs;

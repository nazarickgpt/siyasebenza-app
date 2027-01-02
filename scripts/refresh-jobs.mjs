#!/usr/bin/env node
/**
 * Siyasebenza daily job refresh
 * -----------------------------
 * Pulls ONLY openly published, official job feeds (no scraping of LinkedIn, Indeed or PNet):
 *   1. eThekwini Municipality careers (Oracle Recruiting public API)
 *   2. KZN Provincial Government e-Recruitment portal (public vacancy list + advert PDFs)
 *
 * Approved vacancies from MotherBox's "Approved to publish" Google Sheet are read live by the
 * website itself and are NOT touched here.
 *
 * Writes:
 *   frontend/public/data/jobs.json    (array of job objects, compatible with JobBoard.jsx)
 *   frontend/public/data/digest.json  (daily digest metadata, source health and tip of the day)
 *   frontend/public/data/calendar.json (South African public holidays for the current and next year)
 *
 * If a source fails, cached listings from that source are withheld rather than represented
 * as current. Nothing is ever invented: every listing comes from its source.
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import https from 'node:https';
import http from 'node:http';
import tls from 'node:tls';
import { X509Certificate } from 'node:crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DATA_DIR = resolve(ROOT, 'frontend/public/data');
const JOBS_FILE = resolve(DATA_DIR, 'jobs.json');
const DIGEST_FILE = resolve(DATA_DIR, 'digest.json');
const CALENDAR_FILE = resolve(DATA_DIR, 'calendar.json');

const SAST_OFFSET_MS = 2 * 60 * 60 * 1000;
const UA = 'SiyasebenzaJobsBot/1.0 (https://nazarickgpt.github.io/siyasebenza-app/; public vacancy feeds)';

function sastDateString(date = new Date()) {
  return new Date(date.getTime() + SAST_OFFSET_MS).toISOString().slice(0, 10);
}

/** Closing dates on eThekwini vacancy pages are shown in South African time. */
function sastDateFromTimestamp(value) {
  if (!value) return '';
  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    const date = sastDateString(parsed);
    return validDateString(date) ? date : '';
  }
  const sliced = String(value).slice(0, 10);
  return validDateString(sliced) ? sliced : '';
}

function addDays(dateString, days) {
  const d = new Date(dateString + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function validDateString(value) {
  const date = String(value || '').slice(0, 10);
  const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const parsed = new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]));
  return parsed.getUTCFullYear() === +match[1]
    && parsed.getUTCMonth() + 1 === +match[2]
    && parsed.getUTCDate() === +match[3];
}

function clean(value) {
  return String(value == null ? '' : value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&times;/gi, 'x')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(text, max = 260) {
  const t = clean(text);
  if (t.length <= max) return t;
  return t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}

async function fetchJson(url, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': UA, Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const finalUrl = new URL(res.url);
    if (finalUrl.protocol !== 'https:' || finalUrl.hostname !== new URL(url).hostname) throw new Error('Unexpected off-host or insecure redirect');
    if (!/json/i.test(res.headers.get('content-type') || '')) throw new Error('Unexpected non-JSON API response');
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchText(url, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (!httpsUrl(res.url, ['eservices.gov.za'])) throw new Error('Unexpected off-host or insecure portal redirect');
    const contentType = res.headers.get('content-type') || '';
    if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
      throw new Error(`Unexpected content type: ${contentType || 'unknown'}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function httpsUrl(value, allowedHosts) {
  try {
    const url = new URL(String(value || ''));
    const host = url.hostname.toLowerCase();
    if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) return '';
    if (!allowedHosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`))) return '';
    return url.href;
  } catch (err) {
    return '';
  }
}

/* ---------- Verified certificate-chain completion (KZN portal) ----------
 * The KZN portal serves its leaf certificate without the intermediate that links it to a
 * trusted root, so a strict client cannot build the chain. Like a browser, we read the
 * missing intermediate named in the leaf's Authority Information Access field and check it
 * cryptographically: leaf signed by intermediate, intermediate signed by a bundled trusted
 * root, both inside their validity dates. The page request then runs with full certificate
 * and hostname verification against that verified chain. If any check fails, the source is
 * treated as unavailable. No insecure request is ever made.
 */
function pemFromDer(der) {
  return `-----BEGIN CERTIFICATE-----\n${der.toString('base64').match(/.{1,64}/g).join('\n')}\n-----END CERTIFICATE-----\n`;
}

function readServedLeaf(host, timeoutMs = 20000) {
  return new Promise((resolvePromise, reject) => {
    const socket = tls.connect({ host, servername: host, port: 443, rejectUnauthorized: false }, () => {
      const cert = socket.getPeerCertificate(false);
      socket.end();
      if (!cert || !cert.raw) return reject(new Error('No certificate presented'));
      resolvePromise(pemFromDer(cert.raw));
    });
    socket.setTimeout(timeoutMs, () => socket.destroy(new Error('TLS handshake timed out')));
    socket.on('error', reject);
  });
}

function downloadCertificate(url, timeoutMs = 20000) {
  return new Promise((resolvePromise, reject) => {
    const client = url.startsWith('https:') ? https : http;
    const req = client.get(url, { timeout: timeoutMs }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`Issuer certificate download failed: HTTP ${res.statusCode}`));
      }
      const chunks = [];
      let size = 0;
      res.on('data', (c) => {
        size += c.length;
        if (size > 128 * 1024) res.destroy(new Error('Issuer certificate exceeds size limit'));
        else chunks.push(c);
      });
      res.on('error', reject);
      res.on('end', () => resolvePromise(Buffer.concat(chunks)));
    });
    req.on('timeout', () => req.destroy(new Error('Issuer certificate download timed out')));
    req.on('error', reject);
  });
}

async function verifiedChainFor(host) {
  const leafPem = await readServedLeaf(host);
  const leaf = new X509Certificate(leafPem);
  const now = new Date();
  if (new Date(leaf.validFrom) > now || new Date(leaf.validTo) < now) throw new Error('Leaf certificate is outside its validity dates');
  const aia = String(leaf.infoAccess || '').match(/CA Issuers - URI:(https?:\/\/[^\s,]+)/);
  if (!aia) throw new Error('No issuer certificate location in leaf certificate');
  const issuerUrl = new URL(aia[1]);
  if (issuerUrl.hostname !== 'crt.sectigo.com' || issuerUrl.port || issuerUrl.username || issuerUrl.password || issuerUrl.pathname !== '/SectigoPublicServerAuthenticationCAOVR36.crt' || issuerUrl.search || issuerUrl.hash) throw new Error('Unexpected issuer certificate location');
  const buf = await downloadCertificate(aia[1]);
  const interPem = buf.toString('latin1').includes('BEGIN CERTIFICATE') ? buf.toString('latin1') : pemFromDer(buf);
  const inter = new X509Certificate(interPem);
  if (new Date(inter.validFrom) > now || new Date(inter.validTo) < now) throw new Error('Issuer certificate is outside its validity dates');
  if (!leaf.checkIssued(inter) || !leaf.verify(inter.publicKey)) throw new Error('Leaf certificate was not signed by the fetched issuer certificate');
  const rootOk = tls.rootCertificates.some((rootPem) => {
    const root = new X509Certificate(rootPem);
    return inter.checkIssued(root) && inter.verify(root.publicKey);
  });
  if (!rootOk) throw new Error('Issuer certificate does not chain to a trusted root');
  return [...tls.rootCertificates, interPem];
}

function httpsGetTextWithCa(host, path, ca, timeoutMs = 45000, redirects = 0) {
  return new Promise((resolvePromise, reject) => {
    const req = https.request(
      { host, servername: host, port: 443, path, headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml' }, ca, rejectUnauthorized: true },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects < 3) {
          res.resume();
          let next;
          try { next = new URL(res.headers.location, `https://${host}${path}`); } catch (err) { return reject(new Error('Invalid redirect')); }
          if (!httpsUrl(next.href, ['eservices.gov.za'])) return reject(new Error('Unexpected off-host or insecure portal redirect'));
          return resolvePromise(httpsGetTextWithCa(next.hostname, next.pathname + next.search, ca, timeoutMs, redirects + 1));
        }
        if (res.statusCode !== 200) { res.resume(); return reject(new Error(`HTTP ${res.statusCode}`)); }
        if (!res.socket.authorized) { res.resume(); return reject(new Error('TLS socket was not authorised')); }
        const contentType = res.headers['content-type'] || '';
        if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) { res.resume(); return reject(new Error(`Unexpected content type: ${contentType || 'unknown'}`)); }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolvePromise(Buffer.concat(chunks).toString('utf8')));
      }
    );
    req.setTimeout(timeoutMs, () => req.destroy(new Error('Portal request timed out')));
    req.on('error', reject);
    req.end();
  });
}

function httpsGetBufferWithCa(host, path, ca, timeoutMs = 30000, redirects = 0) {
  return new Promise((resolvePromise, reject) => {
    const req = https.request(
      { host, servername: host, port: 443, path, headers: { 'User-Agent': UA, Accept: 'application/pdf' }, ca, rejectUnauthorized: true },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects < 3) {
          res.resume();
          let next;
          try { next = new URL(res.headers.location, `https://${host}${path}`); } catch (err) { return reject(new Error('Invalid advert PDF redirect')); }
          if (!httpsUrl(next.href, ['eservices.gov.za'])) return reject(new Error('Unexpected off-host or insecure advert PDF redirect'));
          return resolvePromise(httpsGetBufferWithCa(next.hostname, next.pathname + next.search, ca, timeoutMs, redirects + 1));
        }
        if (res.statusCode !== 200) { res.resume(); return reject(new Error(`Advert PDF HTTP ${res.statusCode}`)); }
        if (!res.socket.authorized) { res.resume(); return reject(new Error('Advert PDF TLS socket was not authorised')); }
        if (!/application\/pdf/i.test(res.headers['content-type'] || '')) { res.resume(); return reject(new Error('Advert response was not a PDF')); }
        const chunks = [];
        let size = 0;
        res.on('data', (chunk) => {
          size += chunk.length;
          if (size > 8 * 1024 * 1024) res.destroy(new Error('Advert PDF exceeds 8 MB limit'));
          else chunks.push(chunk);
        });
        res.on('error', reject);
        res.on('end', () => resolvePromise(Buffer.concat(chunks)));
      }
    );
    req.setTimeout(timeoutMs, () => req.destroy(new Error('Advert PDF request timed out')));
    req.on('error', reject);
    req.end();
  });
}

async function fetchKznPdf(value, timeoutMs = 25000) {
  const url = httpsUrl(value, ['eservices.gov.za']);
  if (!url) throw new Error('Invalid KZN advert PDF URL');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let response;
    try {
      response = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': UA, Accept: 'application/pdf' },
      });
    } catch (err) {
      const code = `${err?.code || ''} ${err?.cause?.code || ''} ${err?.message || ''}`;
      if (!/CERT|UNABLE_TO_VERIFY|leaf[_ ]signature|SELF_SIGNED|ERR_TLS/i.test(code)) throw err;
      const requested = new URL(url);
      const ca = await verifiedChainFor(requested.hostname);
      const pdf = await httpsGetBufferWithCa(requested.hostname, requested.pathname + requested.search, ca, timeoutMs);
      if (pdf.length < 5 || pdf.subarray(0, 5).toString('ascii') !== '%PDF-') throw new Error('Advert response did not contain a valid PDF header');
      return pdf;
    }
    if (!response.ok) throw new Error(`Advert PDF HTTP ${response.status}`);
    if (!httpsUrl(response.url, ['eservices.gov.za'])) throw new Error('Unexpected off-host or insecure advert PDF redirect');
    if (!/application\/pdf/i.test(response.headers.get('content-type') || '')) throw new Error('Advert response was not a PDF');
    if (!response.body) throw new Error('Advert PDF response had no body');
    const chunks = [];
    let size = 0;
    const reader = response.body.getReader();
    while (true) {
      const { done, value: chunk } = await reader.read();
      if (done) break;
      size += chunk.byteLength;
      if (size > 8 * 1024 * 1024) {
        await reader.cancel();
        throw new Error('Advert PDF exceeds 8 MB limit');
      }
      chunks.push(Buffer.from(chunk));
    }
    const pdf = Buffer.concat(chunks);
    if (pdf.length < 5 || pdf.subarray(0, 5).toString('ascii') !== '%PDF-') throw new Error('Advert response did not contain a valid PDF header');
    return pdf;
  } finally {
    clearTimeout(timer);
  }
}

let pdftotextUnavailable = false;
async function extractPdfText(pdf, timeoutMs = 15000) {
  if (pdftotextUnavailable) return '';
  return new Promise((resolvePromise) => {
    let settled = false;
    let output = '';
    let stderr = '';
    const child = spawn('pdftotext', ['-layout', '-', '-'], { stdio: ['pipe', 'pipe', 'pipe'] });
    const finish = (text) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolvePromise(text);
    };
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      console.warn('[warn] KZN advert PDF text extraction timed out');
      finish('');
    }, timeoutMs);
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      output += chunk;
      if (output.length > 1024 * 1024) {
        child.kill('SIGKILL');
        console.warn('[warn] KZN advert PDF text exceeded 1 MB; ignoring extracted text');
        finish('');
      }
    });
    child.stderr.on('data', (chunk) => { if (stderr.length < 16000) stderr += chunk; });
    child.on('error', (err) => {
      if (err.code === 'ENOENT') {
        pdftotextUnavailable = true;
        console.warn('[warn] pdftotext is not installed; KZN advert PDFs will remain links but their text fields will be omitted');
      } else {
        console.warn(`[warn] Could not start pdftotext: ${err.message}`);
      }
      finish('');
    });
    child.on('close', (code) => {
      if (code !== 0 && !settled) console.warn(`[warn] pdftotext failed for a KZN advert${stderr.trim() ? `: ${truncate(stderr, 220)}` : ''}`);
      finish(code === 0 ? output : '');
    });
    child.stdin.on('error', () => {});
    child.stdin.end(pdf);
  });
}

/** Category buckets used for filtering on the site. */
function categorise(title = '', description = '') {
  const t = `${title} ${description}`.toLowerCase();
  const rules = [
    [/security|guard|patrol|cctv/, 'Security'],
    [/driver|driver|code 10|code 14|truck|transport|fleet/, 'Driving & Transport'],
    [/nurse|clinical|health|pharmac|doctor|ambulance|paramedic/, 'Health'],
    [/teacher|lecturer|educator|tutor|school|learner/, 'Education & Training'],
    [/engineer|technician|electric|plumb|artisan|mechanical|meter|water|waste|roads|civil/, 'Trades & Technical'],
    [/account|finance|creditor|debtor|bookkeep|payroll|revenue|audit|procure|supply chain/, 'Finance & Admin'],
    [/clerk|admin|secretar|committee|reception|data captur|officer|assistant|typist|records/, 'Admin & Office'],
    [/manager|director|head of|supervisor|chief|principal/, 'Management'],
    [/cleaner|general worker|housekeep|gardener|porter|labourer|litter/, 'General Work'],
    [/retail|sales|cashier|store|shop|merchandis/, 'Retail & Sales'],
    [/social work|social worker|community|counsell|care worker|child/, 'Social & Community'],
    [/it |software|developer|data analyst|network|systems|digital|helpdesk|support engineer/, 'IT & Digital'],
    [/marketing|communicat|media|graphic|writer|content/, 'Marketing & Media'],
    [/human resource|hr |training|development/, 'HR & Training'],
    [/legal|attorney|advocate|compliance/, 'Legal'],
  ];
  for (const [re, label] of rules) if (re.test(t)) return label;
  return 'Other';
}

/* ------------------------------------------------------------------ */
/* 1. eThekwini Municipality (official Oracle Recruiting public API)   */
/* ------------------------------------------------------------------ */
async function fetchEthekwini() {
  const base = 'https://iabzbn.fa.ocs.oraclecloud.com';
  const endpoint =
    `${base}/hcmRestApi/resources/latest/recruitingCEJobRequisitions` +
    `?onlyData=true&expand=requisitionList.secondaryLocations,requisitionList.workLocation` +
    `&finder=findReqs;siteNumber=CX_1,limit=100,offset=0,sortBy=POSTING_DATES_DESC`;
  const data = await fetchJson(endpoint, 35000);
  const item = data?.items?.[0] || {};
  const list = Array.isArray(item.requisitionList) ? item.requisitionList : [];

  const mapped = list.map((r) => {
    if (!/^\d+$/.test(String(r.Id || ''))) return null;
    const rawTitle = clean(r.Title);
    const refMatch = rawTitle.match(/^(\d{6,})\s*-\s*(.+)$/);
    const ref = refMatch ? refMatch[1] : '';
    const title = refMatch ? refMatch[2].trim() : rawTitle;
    // The Oracle endpoint also contains student funding/relief opportunities. They are not jobs.
    if (/\b(?:bursar(?:y|ies)|scholarship|student(?:s)?\s+(?:relief|financial aid)|relief fund)\b/i.test(title)) return null;
    const url = `${base}/hcmUI/CandidateExperience/en/sites/CX_1/job/${encodeURIComponent(r.Id)}`;
    const description = truncate(r.ShortDescriptionStr || '', 240);
    return {
      id: `ethekwini-${r.Id}`,
      oracleId: String(r.Id),
      title,
      ref,
      employer: 'eThekwini Municipality',
      type: clean(r.ContractType || r.WorkerType || r.JobType || '') || 'Municipal vacancy',
      area: 'Durban, KwaZulu-Natal',
      province: 'KwaZulu-Natal',
      description,
      requirements: '',
      pay: '',
      payPeriod: '',
      closing: sastDateFromTimestamp(r.PostingEndDate),
      link: url,
      apply: url,
      published: r.PostedDate ? String(r.PostedDate).slice(0, 10) : '',
      estimated: false,
      sourceId: 'ethekwini',
      source: 'eThekwini Municipality',
      sourceLabel: 'Official municipal careers page',
      category: categorise(title, description),
      remote: false,
    };
  }).filter((job) => job && job.title && job.employer && httpsUrl(job.link, ['oraclecloud.com']));

  // The public list leaves PostingEndDate empty. Each vacancy's detail record carries
  // ExternalPostedEndDate, which the official job page shows as "Apply Before".
  const jobs = await mapLimit(mapped, 4, async (job) => {
    let closing = job.closing;
    try {
      const detailUrl =
        `${base}/hcmRestApi/resources/latest/recruitingCEJobRequisitionDetails` +
        `?onlyData=true&finder=ById;Id=%22${encodeURIComponent(job.oracleId)}%22,siteNumber=CX_1`;
      const detail = await fetchJson(detailUrl, 25000);
      const item = detail?.items?.[0] || {};
      closing = sastDateFromTimestamp(item.ExternalPostedEndDate || item.PostingEndDate) || closing;
    } catch (err) {
      console.warn(`[warn] eThekwini vacancy ${job.oracleId}: ${err.message}; listing kept without a detail closing date`);
    }
    const { oracleId, ...rest } = job;
    return { ...rest, closing };
  });

  return { jobs, note: `${jobs.length} employment vacancies; student funding and relief opportunities excluded` };
}

/* ------------------------------------------------------------------ */
/* 2. KZN Provincial Government e-Recruitment portal (public list)     */
/* ------------------------------------------------------------------ */

function parseKznRows(html) {
  const rows = [];
  const trRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let m;
  while ((m = trRe.exec(html))) {
    const row = m[1];
    if (!/KZNPG\//i.test(row)) continue;
    const cells = [];
    const tdRe = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    let c;
    while ((c = tdRe.exec(row))) cells.push(clean(c[1]));
    const idMatch = row.match(/name="item\.ID"[^>]*value="(\d+)"/i) || row.match(/value="(\d+)"[^>]*name="item\.ID"/i);
    const viewMatch = row.match(/href="([^"]*ViewVacancyForApplying\/\d+)"/i);
    const downloadMatch = row.match(/href="([^"]*DownloadVacancyAd\/\d+)"/i);
    if (cells.length >= 8) {
      rows.push({
        ref: cells[0],
        title: cells[1],
        department: cells[2],
        centre: cells[3],
        type: cells[4],
        pay: cells[5],
        posted: cells[6],
        closing: cells[7],
        id: idMatch ? idMatch[1] : '',
        viewPath: viewMatch ? viewMatch[1] : '',
        downloadPath: downloadMatch ? downloadMatch[1] : '',
      });
    }
  }
  return rows;
}

function kznDate(value) {
  const m = String(value || '').match(/(\d{4})\/(\d{2})\/(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : '';
}

function titleCaseDept(value) {
  const v = clean(value);
  if (!v) return 'KwaZulu-Natal Provincial Government';
  // Keep known acronyms uppercase, title-case the rest.
  const keep = new Set(['KZN', 'HO', 'ICT', 'HR', 'OHSA']);
  return v
    .split(/\s+/)
    .map((w) => (keep.has(w.toUpperCase()) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ');
}

function parseKznAdvertDate(value) {
  const text = clean(value);
  let match = text.match(/\b(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})\b/);
  if (match) {
    const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    const month = monthNames.findIndex((name) => name === match[2].slice(0, 3).toLowerCase()) + 1;
    if (month) {
      const result = `${match[3]}-${String(month).padStart(2, '0')}-${String(match[1]).padStart(2, '0')}`;
      return validDateString(result) ? result : '';
    }
  }
  match = text.match(/\b(\d{4})[/-](\d{1,2})[/-](\d{1,2})\b/);
  if (match) {
    const result = `${match[1]}-${String(match[2]).padStart(2, '0')}-${String(match[3]).padStart(2, '0')}`;
    return validDateString(result) ? result : '';
  }
  match = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/);
  if (match) {
    const result = `${match[3]}-${String(match[2]).padStart(2, '0')}-${String(match[1]).padStart(2, '0')}`;
    return validDateString(result) ? result : '';
  }
  return '';
}

function advertSection(text, startPattern, endPattern, maxLength) {
  const start = startPattern.exec(text);
  if (!start) return '';
  const contentStart = start.index + start[0].length;
  const tail = text.slice(contentStart);
  const end = endPattern.exec(tail);
  return clean(end ? tail.slice(0, end.index) : tail).slice(0, maxLength);
}

function parseKznAdvertText(rawText) {
  const text = clean(rawText);
  if (!text) return {};
  const fieldStop = /\s+(?=(?:Advert Reference Number|Job Title|Job Level|Vacancy Type|Salary|Department|Component|Employment Type|Center|Centre|Number Of Posts)\s*:)/i;
  const salary = advertSection(text, /\bSalary\s*:\s*/i, fieldStop, 240);
  const centre = advertSection(text, /\b(?:Center|Centre)\s*:\s*/i, /\s+(?=(?:Number Of Posts|Duties(?:\/Responsibilities)?|Qualifications and Experience|Additional Information|How to apply|Closing Date)\s*:)/i, 240);
  const duties = advertSection(text, /\bDuties(?:\/Responsibilities| and Responsibilities)?\s*:\s*/i, /\s+(?=(?:Qualifications and Experience|Essential Knowledge|Additional Information|How to apply|Closing Date|DISCLAIMER)\b)/i, 5000);
  const qualifications = advertSection(text, /\bQualifications and Experience\s*:\s*/i, /\s+(?=(?:Essential Knowledge|Additional Information|How to apply|Closing Date|DISCLAIMER)\b)/i, 4000);
  const howToApply = advertSection(text, /\bHow to apply\s*:?\s*/i, /\s+(?=(?:Closing Date|DISCLAIMER)\b)/i, 2500);
  const closingMatch = text.match(/\bClosing Date\s*:\s*([^\n]{1,40})/i);
  return {
    salary,
    centre,
    duties,
    qualifications,
    howToApply,
    closing: closingMatch ? parseKznAdvertDate(closingMatch[1]) : '',
  };
}

async function mapLimit(items, limit, mapper) {
  const results = new Array(items.length);
  let nextIndex = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      results[index] = await mapper(items[index], index);
    }
  }));
  return results;
}

function lifecycleKey(job) {
  const identity = job?.id ? String(job.id) : String(job?.link || '').toLowerCase();
  return `${String(job?.sourceId || '')}:${identity}`;
}

function trackJobLifecycle(jobs, previousJobs, previousActive, previousRetired, today) {
  const prevById = new Map();
  const prevByLink = new Map();
  previousJobs.forEach((job) => {
    if (job?.id) prevById.set(String(job.id), job);
    if (job?.link) prevByLink.set(String(job.link).toLowerCase(), job);
  });

  const activeByKey = new Map();
  for (const record of previousActive) {
    if (!record || !record.sourceId || !record.id) continue;
    const firstSeen = validDateString(record.firstSeen) ? String(record.firstSeen).slice(0, 10) : '';
    const lastSeen = validDateString(record.lastSeen) ? String(record.lastSeen).slice(0, 10) : '';
    if (!firstSeen || !lastSeen) continue;
    const cleanRecord = {
      sourceId: String(record.sourceId),
      id: String(record.id),
      link: String(record.link || ''),
      firstSeen,
      lastSeen,
    };
    activeByKey.set(lifecycleKey(cleanRecord), cleanRecord);
  }

  const retiredByKey = new Map();
  for (const record of previousRetired) {
    if (!record || !record.sourceId || !record.id) continue;
    const firstSeen = validDateString(record.firstSeen) ? String(record.firstSeen).slice(0, 10) : '';
    const retiredAt = validDateString(record.retiredAt) ? String(record.retiredAt).slice(0, 10) : '';
    if (!firstSeen || !retiredAt) continue;
    const cleanRecord = {
      sourceId: String(record.sourceId),
      id: String(record.id),
      link: String(record.link || ''),
      firstSeen,
      retiredAt,
      lastSeen: validDateString(record.lastSeen) ? String(record.lastSeen).slice(0, 10) : retiredAt,
    };
    retiredByKey.set(lifecycleKey(cleanRecord), cleanRecord);
  }

  let expiredNoClosing = 0;
  const trackedJobs = [];
  const seenKeys = new Set();
  for (const job of jobs) {
    const prev = prevById.get(String(job.id)) || prevByLink.get(String(job.link).toLowerCase());
    const key = lifecycleKey(job);
    const active = activeByKey.get(key);
    const firstSeen = active?.firstSeen
      || (prev?.firstSeen && validDateString(prev.firstSeen) ? String(prev.firstSeen).slice(0, 10) : today);
    const tracked = { ...job, firstSeen, lastSeen: today };
    seenKeys.add(key);

    // Retired IDs remain tombstoned even if the source later republishes them.
    const retired = retiredByKey.get(key);
    if (retired) {
      retired.lastSeen = today;
      activeByKey.delete(key);
      continue;
    }

    // A closing date supplied before retirement ends no-closing-date tracking.
    if (tracked.closing) {
      activeByKey.delete(key);
      trackedJobs.push(tracked);
      continue;
    }

    const ageDays = Math.round((Date.parse(today + 'T00:00:00Z') - Date.parse(firstSeen + 'T00:00:00Z')) / 86400000);
    if (ageDays >= 30) {
      expiredNoClosing += 1;
      retiredByKey.set(key, {
        sourceId: String(job.sourceId || ''),
        id: String(job.id || ''),
        link: String(job.link || ''),
        firstSeen,
        retiredAt: today,
        lastSeen: today,
      });
      activeByKey.delete(key);
      continue;
    }
    activeByKey.set(key, {
      sourceId: String(job.sourceId || ''),
      id: String(job.id || ''),
      link: String(job.link || ''),
      firstSeen,
      lastSeen: today,
    });
    trackedJobs.push(tracked);
  }

  // Age persisted listings even if they disappeared temporarily or their source failed.
  // lastSeen remains the last actual source observation, not the date this check ran.
  for (const [key, record] of activeByKey) {
    if (seenKeys.has(key)) continue;
    const ageDays = Math.round((Date.parse(today + 'T00:00:00Z') - Date.parse(record.firstSeen + 'T00:00:00Z')) / 86400000);
    if (ageDays >= 30) {
      expiredNoClosing += 1;
      retiredByKey.set(key, { ...record, retiredAt: today });
      activeByKey.delete(key);
    }
  }

  return {
    jobs: trackedJobs,
    expiredNoClosing,
    activeNoClosing: [...activeByKey.values()],
    retiredNoClosing: [...retiredByKey.values()],
  };
}

async function fetchKzn() {
  const portal = 'https://www.eservices.gov.za/eRecruitmentCitizenKZN/Vacancy/BrowseVacancy/1';
  // Strict fetch first. If the portal omits its intermediate certificate, complete and verify
  // the chain (see verifiedChainFor); anything that fails verification keeps the source off.
  let html;
  try {
    html = await fetchText(portal, 45000);
  } catch (err) {
    const code = `${err?.code || ''} ${err?.cause?.code || ''} ${err?.message || ''}`;
    if (!/CERT|UNABLE_TO_VERIFY|leaf[_ ]signature|SELF_SIGNED|ERR_TLS/i.test(code)) throw err;
    const ca = await verifiedChainFor('www.eservices.gov.za');
    html = await httpsGetTextWithCa('www.eservices.gov.za', '/eRecruitmentCitizenKZN/Vacancy/BrowseVacancy/1', ca);
  }
  if (!/eRecruitment|KZNPG\//i.test(html)) throw new Error('Unexpected portal response; vacancy page could not be verified');
  const rows = parseKznRows(html);
  const seen = new Set();
  const eligibleRows = [];
  for (const r of rows) {
    if (!r.title || !r.ref || seen.has(r.ref)) continue;
    seen.add(r.ref);
    const id = r.id || r.ref.split('/').pop();
    const hasSpecificAdvert = /^\d+$/.test(String(id || ''));
    eligibleRows.push({ row: r, id: hasSpecificAdvert ? String(id) : `ref-${r.ref.replace(/[^A-Za-z0-9-]/g, '-')}`, hasSpecificAdvert });
  }
  const jobs = await mapLimit(eligibleRows, 4, async ({ row: r, id, hasSpecificAdvert }) => {
    const advertUrl = hasSpecificAdvert
      ? httpsUrl(`https://www.eservices.gov.za/eRecruitmentCitizenKZN/Vacancy/DownloadVacancyAd/${id}`, ['eservices.gov.za'])
      : '';
    let advert = {};
    if (advertUrl) {
      try {
        // One request and one pdftotext pass per listing during this refresh.
        const pdf = await fetchKznPdf(advertUrl);
        advert = parseKznAdvertText(await extractPdfText(pdf));
      } catch (err) {
        console.warn(`[warn] KZN advert ${id}: ${err.message}; retaining the official vacancy-list fields`);
      }
    }
    const centre = clean(advert.centre) || clean(r.centre);
    const salary = clean(advert.salary) || clean(r.pay);
    const listClosing = kznDate(r.closing);
    const closing = advert.closing || listClosing;
    const link = advertUrl || httpsUrl(portal, ['eservices.gov.za']);
    return {
      id: `kzn-${id}`,
      title: clean(r.title),
      ref: r.ref,
      employer: titleCaseDept(r.department),
      type: clean(r.type) || 'Government vacancy',
      area: [centre, 'KwaZulu-Natal'].filter(Boolean).join(', '),
      centre,
      province: 'KwaZulu-Natal',
      description: truncate(advert.duties || '', 5000),
      duties: advert.duties || '',
      qualifications: advert.qualifications || '',
      howToApply: advert.howToApply || '',
      requirements: advert.qualifications || '',
      salary,
      pay: salary,
      payPeriod: '',
      closing,
      closingDate: closing,
      closingDateSource: advert.closing ? 'Official advert PDF' : (listClosing ? 'Official vacancy list' : ''),
      link,
      apply: link,
      published: kznDate(r.posted),
      estimated: false,
      sourceId: 'kzn',
      source: 'KZN Government e-Recruitment',
      sourceLabel: advertUrl ? 'Official provincial advert PDF' : 'Official provincial vacancy list',
      category: categorise(r.title, advert.duties || ''),
      remote: false,
    };
  });
  const verifiedJobs = jobs.filter((job) => job.link);
  return { jobs: verifiedJobs, note: `${verifiedJobs.length} live provincial vacancies` };
}

/* ------------------------------------------------------------------ */
/* Daily tips                                                          */
/* ------------------------------------------------------------------ */
const TIPS = [
  { title: 'Mirror the job ad in your top 5 lines', body: 'Recruiters scan for the job title and the top skills in the advert. Put them in your headline and first bullet points so your CV survives the first 10 seconds.' },
  { title: 'Use an email address that sounds like you', body: 'firstname.lastname@gmail.com beats coolguy2005@yahoo.com. Check your spam folder the day after you apply — interview invites often land there.' },
  { title: 'Never pay for a job', body: 'A real employer never asks you to pay for a job, a background check, training or a uniform before you start. If money is requested, walk away and report it.' },
  { title: 'Follow up after 5 working days', body: 'A short, polite WhatsApp or email asking about the status of your application shows you are serious. Keep it to two sentences.' },
  { title: 'Use STAR for tough interview questions', body: 'Situation, Task, Action, Result. Describe the problem, what you had to do, what you did, and the outcome — with a number if you can.' },
  { title: 'Government jobs need a Z83 form', body: 'Public service posts ask for the latest Z83 form, a CV and certified copies. Download the editable Z83 from the DPSA website and fill in every section.' },
  { title: 'Put the reference number in your subject line', body: 'When you email a government application, use the reference number and the post title as the subject. It makes sure your application reaches the right shortlist.' },
  { title: 'Keep a certified-copy folder', body: 'Have certified copies of your ID, matric certificate and qualifications ready. Check each advert for how old the certification may be.' },
  { title: 'Say what you achieved, not just what you did', body: '"Handled 60 customer queries a day and kept complaints under 2%" is stronger than "handled customer queries".' },
  { title: 'Apply where you can be found again', body: 'Create free profiles on LinkedIn, Indeed and PNet and upload your CV. Recruiters search those sites even when they are not advertising.' },
  { title: 'Check the closing date before you rush', body: 'Many applicants miss the closing date by one day. Save the job on this site and check "Closing soon" in the daily digest.' },
  { title: 'Explain gaps honestly and briefly', body: 'If you were studying, caring for family or looking for work, say so in one line. A clear reason beats an unexplained gap.' },
  { title: 'Dress one level up for the interview', body: 'Clean, neat and simple wins. Arrive 15 minutes early, bring your ID and a copy of your CV, and greet everyone politely.' },
  { title: 'Ask a question at the end', body: '"What would a successful first three months look like in this role?" is a strong question that shows you are already thinking about the job.' },
];

async function buildCalendar(previousCalendar = {}) {
  const currentYear = Number(sastDateString().slice(0, 4));
  const years = [currentYear, currentYear + 1];
  const previousHolidays = Array.isArray(previousCalendar.holidays) ? previousCalendar.holidays : [];
  const previousStatus = Object.fromEntries((Array.isArray(previousCalendar.yearStatus)
    ? previousCalendar.yearStatus : []).map((item) => [item.year, item]));
  // Fetch each year independently. A failure for next year must not discard this
  // year's verified dates (or prevent the jobs feed from refreshing).
  const results = await Promise.all(years.map(async (year) => {
    try {
      const data = await fetchJson(`https://date.nager.at/api/v3/PublicHolidays/${year}/ZA`, 20000);
      if (!Array.isArray(data)) throw new Error(`Holiday API returned an invalid list for ${year}`);
      const holidays = data.filter((holiday) => holiday?.countryCode === 'ZA'
        && validDateString(holiday.date)
        && String(holiday.date).slice(0, 4) === String(year)
        && (holiday.name || holiday.localName))
        .map((holiday) => ({
          date: String(holiday.date).slice(0, 10),
          name: clean(holiday.name || holiday.localName),
          localName: clean(holiday.localName || holiday.name),
        }));
      if (!holidays.length) throw new Error(`Holiday API returned no South African holidays for ${year}`);
      return {
        year,
        ok: true,
        count: holidays.length,
        lastVerifiedAt: new Date().toISOString(),
        holidays,
      };
    } catch (err) {
      console.warn(`[warn] South African public holidays ${year}: ${err.message} — using previous verified data if available`);
      const preserved = previousHolidays.filter((holiday) => String(holiday.date || '').startsWith(`${year}-`));
      return {
        year,
        ok: false,
        count: preserved.length,
        lastVerifiedAt: previousStatus[year]?.lastVerifiedAt || previousCalendar.generatedAt || null,
        usedPrevious: preserved.length > 0,
        error: clean(err.message).slice(0, 180),
        holidays: preserved,
      };
    }
  }));
  const holidays = results.flatMap((result) => result.holidays)
    .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
  const yearStatus = results.map(({ holidays: _holidays, ...status }) => status);
  return {
    countryCode: 'ZA',
    country: 'South Africa',
    years,
    generatedAt: new Date().toISOString(),
    source: 'Nager.Date public holidays API',
    ok: yearStatus.every((status) => status.ok),
    yearStatus,
    holidays,
  };
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */
async function main() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });

  let previousDigest = {};
  let previousCalendar = {};
  let previousJobs = [];

  if (existsSync(DIGEST_FILE)) {
    try {
      previousDigest = JSON.parse(readFileSync(DIGEST_FILE, 'utf8')) || {};
    } catch (err) {
      console.warn('Could not read previous digest.json:', err.message);
    }
  }
  if (existsSync(JOBS_FILE)) {
    try {
      const parsedJobs = JSON.parse(readFileSync(JOBS_FILE, 'utf8'));
      if (Array.isArray(parsedJobs)) previousJobs = parsedJobs;
    } catch (err) {
      console.warn('Could not read previous jobs.json:', err.message);
    }
  }
  if (existsSync(CALENDAR_FILE)) {
    try {
      previousCalendar = JSON.parse(readFileSync(CALENDAR_FILE, 'utf8')) || {};
    } catch (err) {
      console.warn('Could not read previous calendar.json:', err.message);
    }
  }

  const today = sastDateString();
  const sources = [
    { id: 'ethekwini', name: 'eThekwini Municipality', run: fetchEthekwini },
    { id: 'kzn', name: 'KZN Government e-Recruitment', run: fetchKzn },
  ];

  const report = [];
  let collected = [];

  for (const source of sources) {
    try {
      const result = await source.run();
      const jobs = Array.isArray(result?.jobs) ? result.jobs : [];
      collected = collected.concat(jobs);
      report.push({
        id: source.id,
        name: source.name,
        ok: true,
        secureTransport: true,
        count: jobs.length,
        lastVerifiedAt: new Date().toISOString(),
        note: result?.note || '',
      });
      console.log(`[ok] ${source.name}: ${jobs.length} jobs`);
    } catch (err) {
      const oldSource = (previousDigest.sources || []).find((s) => s.id === source.id) || {};
      const lastVerifiedAt = oldSource.lastVerifiedAt || (oldSource.ok ? previousDigest.generatedAt : '');
      // Never present cached data from a failed source as an open/current listing.
      report.push({
        id: source.id,
        name: source.name,
        ok: false,
        count: 0,
        lastVerifiedAt: lastVerifiedAt || null,
        note: source.id === 'kzn' && /CERT|certificate|UNABLE_TO_VERIFY|leaf[_ ]signature/i.test(`${err.message} ${err.cause?.code || ''}`)
          ? 'HTTPS certificate chain could not be verified; listings withheld.'
          : `Source unavailable; cached listings withheld${lastVerifiedAt ? ` (last verified ${lastVerifiedAt})` : ''}.`,
      });
      console.warn(`[warn] ${source.name}: ${err.message} — cached listings withheld`);
    }
  }

  // Drop duplicates and expired listings.
  const seen = new Set();
  const domains = { ethekwini: ['oraclecloud.com'], kzn: ['eservices.gov.za'] };
  const jobs = collected.filter((j) => {
    if (!j || !j.title || !j.employer || !j.link) return false;
    const verifiedLink = httpsUrl(j.link, domains[j.sourceId] || []);
    if (!verifiedLink) return false;
    j.link = verifiedLink;
    if (j.apply) j.apply = httpsUrl(j.apply, domains[j.sourceId] || []) || verifiedLink;
    if (j.closing) {
      if (!validDateString(j.closing)) return false;
      j.closing = String(j.closing).slice(0, 10);
    }
    if (j.published && !validDateString(j.published)) j.published = '';
    const key = j.sourceId === 'kzn' && j.id ? String(j.id) : verifiedLink.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    if (j.closing && j.closing < today) return false;
    return true;
  });

  // Preserve first-seen dates for displayed listings and retirement tombstones for
  // no-closing-date listings that age out, so a still-listed record cannot reset to new.
  const lifecycle = trackJobLifecycle(
    jobs,
    previousJobs,
    Array.isArray(previousDigest.activeNoClosing) ? previousDigest.activeNoClosing : [],
    Array.isArray(previousDigest.retiredNoClosing) ? previousDigest.retiredNoClosing : [],
    today,
  );
  const expiredNoClosing = lifecycle.expiredNoClosing;
  jobs.length = 0;
  jobs.push(...lifecycle.jobs);
  // Newest first; listings with a closing date first inside the same date.
  jobs.sort((a, b) => {
    const pd = String(b.published || '').localeCompare(String(a.published || ''));
    if (pd !== 0) return pd;
    return String(a.closing || '9999').localeCompare(String(b.closing || '9999'));
  });

  const digest = {
    date: today,
    generatedAt: new Date().toISOString(),
    total: jobs.length,
    newToday: jobs.filter((j) => j.published && String(j.published).slice(0, 10) === today).length,
    closingSoon: jobs.filter((j) => j.closing && j.closing <= addDays(today, 7)).length,
    expiredNoClosing,
    firstSeenTracking: true,
    activeNoClosing: lifecycle.activeNoClosing,
    retiredNoClosing: lifecycle.retiredNoClosing,
    sources: report,
    tip: TIPS[Math.abs(Math.floor(Date.parse(today + 'T00:00:00Z') / 86400000)) % TIPS.length],
  };

  const calendar = await buildCalendar(previousCalendar);

  writeFileSync(JOBS_FILE, JSON.stringify(jobs, null, 2) + '\n');
  writeFileSync(DIGEST_FILE, JSON.stringify(digest, null, 2) + '\n');
  writeFileSync(CALENDAR_FILE, JSON.stringify(calendar, null, 2) + '\n');

  console.log(`Saved ${jobs.length} jobs and digest for ${today} at ${digest.generatedAt}`);
  for (const s of report) console.log(`  - ${s.name}: ${s.ok ? 'ok' : 'FAILED'} (${s.count}) ${s.note}`);
}

main().catch((err) => {
  console.error('Refresh failed:', err);
  process.exit(1);
});

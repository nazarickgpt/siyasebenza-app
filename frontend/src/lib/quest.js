import { useSyncExternalStore } from 'react';
import { jobKey } from './jobs';

/**
 * Siyasebenza Quest — the game layer.
 * Points are only awarded for real job-search steps the visitor takes (saving a job,
 * ticking CV checks, logging an application, practising interview answers, spotting scams).
 * Everything is stored in this browser only (localStorage) — no account, no server.
 */

const STORAGE_KEY = 'sya-quest-v1';

const EMPTY = {
  xp: 0,
  awards: {},
  log: [],
  saved: [],
  applications: [],
  cv: {},
  interview: {},
  scam: {},
  streak: { count: 0, last: '' },
  created: 0,
};

let snapshot = null;
const listeners = new Set();

export function todayKey(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Johannesburg',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch (err) {
    return date.toISOString().slice(0, 10);
  }
}

function read() {
  if (snapshot) return snapshot;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      snapshot = {
        ...EMPTY,
        ...parsed,
        awards: parsed.awards || {},
        log: Array.isArray(parsed.log) ? parsed.log : [],
        saved: Array.isArray(parsed.saved) ? parsed.saved : [],
        applications: Array.isArray(parsed.applications) ? parsed.applications : [],
        cv: parsed.cv || {},
        interview: parsed.interview || {},
        scam: parsed.scam || {},
        streak: { ...EMPTY.streak, ...(parsed.streak || {}) },
      };
      return snapshot;
    }
  } catch (err) {
    /* corrupted or unavailable storage: start fresh */
  }
  snapshot = { ...EMPTY, created: Date.now() };
  return snapshot;
}

function persist(next) {
  snapshot = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (err) {
    /* storage full or blocked: keep in memory for this visit */
  }
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function getSnapshot() {
  return read();
}

export function useQuest() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** Award XP once for a real action. Returns true if points were given. */
export function addXp(type, key, xp, label) {
  const cur = read();
  const id = `${type}:${key}`;
  if (cur.awards[id]) return false;
  const today = todayKey();
  const yesterday = todayKey(new Date(Date.now() - 86400000));
  let streak = cur.streak || { count: 0, last: '' };
  if (streak.last !== today) {
    streak = { count: streak.last === yesterday ? (streak.count || 0) + 1 : 1, last: today };
  }
  const entry = { id, type, key, xp, label, day: today, ts: Date.now() };
  persist({
    ...cur,
    xp: (cur.xp || 0) + xp,
    awards: { ...cur.awards, [id]: today },
    log: [entry, ...(cur.log || [])].slice(0, 80),
    streak,
  });
  return true;
}

/* ----------------------------- Saved jobs ----------------------------- */
export function toggleSave(job) {
  const cur = read();
  const key = job.key || jobKey(job);
  if (cur.saved.includes(key)) {
    persist({ ...cur, saved: cur.saved.filter((k) => k !== key) });
    return false;
  }
  persist({ ...cur, saved: [...cur.saved, key] });
  addXp('save', key, 2, `Saved job: ${job.title}`);
  return true;
}

/* --------------------------- Application log -------------------------- */
export function logApplication({ title, employer, link }) {
  const cur = read();
  const id = `app-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const app = {
    id,
    title: title || 'Application',
    employer: employer || '',
    link: link || '',
    status: 'Applied',
    date: todayKey(),
  };
  persist({ ...cur, applications: [app, ...(cur.applications || [])] });

  const today = todayKey();
  const loggedToday = (read().log || []).filter((l) => l.type === 'apply' && l.day === today).length;
  if (loggedToday < 5) {
    addXp('apply', id, 15, `Application sent: ${app.title}${app.employer ? ' · ' + app.employer : ''}`);
  }
  return app;
}

export function updateApplication(id, status) {
  const cur = read();
  persist({
    ...cur,
    applications: (cur.applications || []).map((a) => (a.id === id ? { ...a, status } : a)),
  });
  if (status === 'Interview') addXp('stage', `${id}:interview`, 20, 'Interview invitation logged');
  if (status === 'Offer') addXp('stage', `${id}:offer`, 50, 'Job offer logged');
}

export function removeApplication(id) {
  const cur = read();
  persist({ ...cur, applications: (cur.applications || []).filter((a) => a.id !== id) });
}

/* ------------------------------ CV check ------------------------------ */
export function toggleCv(id) {
  const cur = read();
  const on = !cur.cv[id];
  persist({ ...cur, cv: { ...cur.cv, [id]: on } });
  if (on) addXp('cv', id, 4, `CV check: ${CV_ITEMS.find((i) => i.id === id)?.label || id}`);
  return on;
}

/* --------------------------- Interview drill -------------------------- */
export function practiseInterview(id) {
  const cur = read();
  if (!cur.interview[id]) persist({ ...cur, interview: { ...cur.interview, [id]: true } });
  return addXp('interview', id, 8, `Practised interview answer: ${INTERVIEW_QUESTIONS.find((q) => q.id === id)?.q || id}`);
}

/* ---------------------------- Scam spotter ---------------------------- */
export function answerScam(id, correct) {
  if (!correct) return false;
  const cur = read();
  if (!cur.scam[id]) persist({ ...cur, scam: { ...cur.scam, [id]: true } });
  return addXp('scam', id, 6, `Spotted a scam: ${SCAM_QUESTIONS.find((q) => q.id === id)?.label || id}`);
}

/* ------------------------------- Toolkit ------------------------------ */
export function markRead(id, label) {
  return addXp('read', id, 3, `Read: ${label}`);
}

/* ------------------------------- Levels ------------------------------- */
export const LEVELS = [
  { name: 'Sifika', en: 'Arrived', min: 0 },
  { name: 'Sifunda', en: 'Learning', min: 40 },
  { name: 'Silungiselela', en: 'Preparing', min: 110 },
  { name: 'Sithumela', en: 'Sending applications', min: 210 },
  { name: 'Silandela', en: 'Following up', min: 350 },
  { name: 'Siphumelela', en: 'Succeeding', min: 520 },
  { name: 'Siyasebenza', en: 'Working', min: 750 },
];

export function levelInfo(xp = 0) {
  let index = 0;
  LEVELS.forEach((lvl, i) => {
    if (xp >= lvl.min) index = i;
  });
  const cur = LEVELS[index];
  const next = LEVELS[index + 1];
  return {
    index,
    name: cur.name,
    en: cur.en,
    min: cur.min,
    next: next ? next.min : null,
    toNext: next ? Math.max(0, next.min - xp) : 0,
    pct: next ? Math.min(100, Math.round(((xp - cur.min) / (next.min - cur.min)) * 100)) : 100,
  };
}

/* ------------------------------ Missions ------------------------------ */
export const MISSIONS = [
  { id: 'save', type: 'save', target: 1, xp: 10, label: 'Save 1 job you want to apply for', cta: 'Go to jobs', href: '#jobs' },
  { id: 'cv', type: 'cv', target: 2, xp: 10, label: 'Tick 2 items on your CV check', cta: 'Open CV check', href: '#cv-check' },
  { id: 'apply', type: 'apply', target: 1, xp: 15, label: 'Log 1 application you sent today', cta: 'Log an application', href: '#log-application' },
  { id: 'interview', type: 'interview', target: 1, xp: 10, label: 'Practise 1 interview answer', cta: 'Start drill', href: '#interview-drill' },
  { id: 'scam', type: 'scam', target: 2, xp: 10, label: 'Spot 2 job scams', cta: 'Play Scam Spotter', href: '#scam-spotter' },
  { id: 'read', type: 'read', target: 1, xp: 5, label: 'Read 1 SA job-seeker fact', cta: 'Open toolkit', href: '#toolkit' },
];

export function missionsForDay(day = todayKey()) {
  let h = 0;
  for (let i = 0; i < day.length; i++) h = (h * 31 + day.charCodeAt(i)) >>> 0;
  const start = h % MISSIONS.length;
  return [0, 1, 2].map((i) => MISSIONS[(start + i) % MISSIONS.length]);
}

export function missionCount(state, mission, day = todayKey()) {
  return (state.log || []).filter((l) => l.type === mission.type && l.day === day).length;
}

/* ------------------------------ Badges -------------------------------- */
export const BADGES = [
  { id: 'first', label: 'First Step', desc: 'Log your first application', icon: 'footprints', test: (s) => (s.log || []).some((l) => l.type === 'apply') },
  { id: 'saver', label: 'Job Saver', desc: 'Save 3 jobs', icon: 'bookmark', test: (s) => (s.saved || []).length >= 3 },
  { id: 'cv', label: 'CV Ready', desc: 'Tick all 12 CV checks', icon: 'file-check', test: (s) => Object.values(s.cv || {}).filter(Boolean).length >= CV_ITEMS.length },
  { id: 'interview', label: 'Interview Ready', desc: 'Practise 5 interview answers', icon: 'mic', test: (s) => Object.values(s.interview || {}).filter(Boolean).length >= 5 },
  { id: 'scam', label: 'Scam Sharp', desc: 'Spot 5 job scams', icon: 'shield', test: (s) => Object.values(s.scam || {}).filter(Boolean).length >= 5 },
  { id: 'streak3', label: 'On a Roll', desc: '3-day streak', icon: 'flame', test: (s) => (s.streak?.count || 0) >= 3 },
  { id: 'week', label: 'Week Warrior', desc: '7-day streak', icon: 'calendar', test: (s) => (s.streak?.count || 0) >= 7 },
  { id: 'level', label: 'Moving Up', desc: 'Reach level 4', icon: 'trending-up', test: (s) => levelInfo(s.xp || 0).index >= 3 },
];

/* ----------------------------- CV check ------------------------------- */
export const CV_ITEMS = [
  { id: 'name', label: 'My full name matches my ID exactly', tip: 'Employers check your ID at the interview. Nicknames on a CV cause problems later.' },
  { id: 'headline', label: 'A short headline under my name says the job I want', tip: 'Example: "Retail Sales Assistant · 3 years experience · Durban".' },
  { id: 'contact', label: 'Phone, email and area are at the top', tip: 'Area is enough — like "KwaMashu, Durban". You do not need your street address.' },
  { id: 'email', label: 'My email address looks professional', tip: 'firstname.lastname@gmail.com is safer than a nickname address.' },
  { id: 'length', label: 'It is 1–2 pages long', tip: 'Under 10 years of experience: keep it to 1–2 pages. Recruiters spend seconds on the first scan.' },
  { id: 'order', label: 'My most recent job or experience is first, with dates', tip: 'Use month and year, e.g. "Dec 2024 – Present". Newest first.' },
  { id: 'bullets', label: 'My bullets show results, not just duties', tip: '"Served 60+ customers a day" beats "customer service".' },
  { id: 'skills', label: 'My skills match the words in the job ad', tip: 'Read the advert and copy the top 5 skills you honestly have.' },
  { id: 'gaps', label: 'There are no unexplained gaps', tip: 'If you were studying or looking for work, say so in one short line.' },
  { id: 'qualifications', label: 'My matric and qualifications are listed', tip: 'Include the year and the institution. Add NQF level if you know it.' },
  { id: 'references', label: 'I have 2–3 references who agreed to be contacted', tip: 'Ask them first. Give their name, role, company and phone number.' },
  { id: 'proof', label: 'I checked spelling and removed fancy graphics', tip: 'Plain headings and standard fonts work best with ATS screening software.' },
];

/* ------------------------- Interview questions ------------------------ */
export const INTERVIEW_QUESTIONS = [
  { id: 'intro', q: 'Tell me about yourself.', tip: 'Keep it to 60 seconds: who you are, what you have done, why you are here.', answer: 'Start with your name and the work you do or want. Give one recent example of your experience, one strength, and finish with why this job is the next step. Example: "I enjoy helping customers find what they need. I am reliable and eager to learn, and I would like to develop my skills in this role." Use examples that are true for you.' },
  { id: 'why', q: 'Why do you want this job?', tip: 'Link the company, the role and your skills. Show you read the advert.', answer: 'Mention something specific about the employer (their reputation, products or values), then the tasks in the advert that you enjoy, then what you bring. Example: "I\'ve shopped at your store for years and I like how your team greets customers. The advert asks for someone who can work weekends and handle stock — that\'s exactly what I did at my last job."' },
  { id: 'strength', q: 'What is your biggest strength?', tip: 'Pick one strength that matters for this job and prove it with a short story.', answer: 'Name the strength, then give a quick example with a result. Example: "Reliability. In my last job I opened the store on time for 12 months and only missed one shift when I was sick."' },
  { id: 'weakness', q: 'What is a weakness you are working on?', tip: 'Be honest, pick something real but not fatal, and show the fix.', answer: 'Example: "I used to take on too much at once. I\'ve started writing a short list at the start of each shift and checking it with my supervisor, and it has helped me finish my tasks on time."' },
  { id: 'hire', q: 'Why should we hire you?', tip: 'Summarise your top two matches to the advert, then your attitude.', answer: 'Example: "You need someone who can work with customers and keep stock accurate. I\'ve done both for three years, I\'m reliable on weekends, and I learn new systems quickly — I can start straight away."' },
  { id: 'problem', q: 'Tell me about a time you solved a problem.', tip: 'Use STAR: Situation, Task, Action, Result.', answer: 'Example: "A customer wanted an item we had run out of (Situation). It was her daughter\'s birthday (Task). I checked other branches and called one that had it, then arranged a transfer (Action). She got it the next day and came back to thank me (Result)."' },
  { id: 'customer', q: 'How do you handle a difficult customer?', tip: 'Show calm, listening and following the rules.', answer: 'Example: "I listen without interrupting, repeat back what they need so they know I understand, fix what I can, and call my supervisor if it is above my authority. I never argue in front of other customers."' },
  { id: 'future', q: 'Where do you see yourself in five years?', tip: 'Show ambition that fits the company, not a plan to leave.', answer: 'Example: "I want to grow in this company — learn more about stock and training, and become a supervisor who can lead a small team."' },
  { id: 'last', q: 'Why did you leave your last job?', tip: 'Keep it short and positive. Never insult your old boss.', answer: 'Example: "I\'m looking for a new challenge and more hours. My last contract ended / I wanted a role closer to home where I can grow." Then move on to what you want next.' },
  { id: 'questions', q: 'Do you have any questions for us?', tip: 'Always say yes. Prepare two questions before the interview.', answer: 'Good questions: "What would a successful first three months look like in this role?" and "What training do you provide for new staff?" Avoid asking about leave or pay in the first interview unless they bring it up.' },
];

/* --------------------------- Scam spotter ----------------------------- */
export const SCAM_QUESTIONS = [
  { id: 'pay', label: 'Pay for a background check', statement: 'An "employer" says you got the job, but you must pay R350 for a background check before your first shift.', isScam: true, explain: 'Upfront payment requests are a major warning sign. Verify the vacancy independently with the employer using contact details from its official website.' },
  { id: 'otp', label: 'Bank PIN or OTP', statement: 'A recruiter says you got the job without an interview and asks for your bank PIN and the OTP sent to your phone.', isScam: true, explain: 'Never share your PIN or OTP with anyone. A real employer only needs your banking details on a proper employee form after you are hired.' },
  { id: 'vague', label: 'R15 000 a week, no company name', statement: 'A WhatsApp message offers R15 000 a week for packing boxes at home. There is no company name, only a number to reply to.', isScam: true, explain: 'A job with no employer, no office and pay that is too good to be true is a warning sign. Check the company exists before you reply.' },
  { id: 'gmail', label: 'Gmail address asking for documents', statement: 'An email from a free Gmail address that does not match the company name asks for your ID and bank details before any interview.', isScam: true, explain: 'Be very careful: verify the recruiter independently before sharing documents. Small businesses may use free email, but unexpected requests for bank details are a warning sign.' },
  { id: 'dpsa', label: 'DPSA circular with a reference number', statement: 'A post appears in the vacancy circular you opened directly on the official DPSA website, with a reference number and application instructions.', isScam: false, explain: 'Official DPSA circulars list public-service vacancies. Check the reference, closing date and instructions on the actual government site; copied advertisements can be faked.' },
  { id: 'eWallet', label: 'Pay for a uniform by eWallet', statement: 'You are asked to pay for "training materials" or a "uniform" by eWallet before you start work.', isScam: true, explain: 'An upfront request to pay an individual for a uniform or training is a strong warning sign. Verify the job directly with the employer before taking action.' },
  { id: 'office', label: 'Interview at a real office, bring certified copies', statement: 'A company invites you for an interview at its real office and asks you to bring certified copies of your ID and qualifications — not money.', isScam: false, explain: 'That is normal. Bring certified copies and your CV, and ask for the interviewer\'s name and the job reference number.' },
  { id: 'push', label: '"Push your CV for R200"', statement: 'Someone on Facebook says they can "push your CV to the top of the shortlist" for R200.', isScam: true, explain: 'Nobody can buy you a place on a shortlist. Only apply through the official advert and its official link.' },
];

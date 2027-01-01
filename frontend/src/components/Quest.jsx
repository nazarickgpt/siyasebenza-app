import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame, Bookmark, FileCheck2, Mic, ShieldCheck, CalendarDays, TrendingUp, Footprints, Trophy,
  CheckCircle2, Circle, ChevronRight, ChevronDown, Send, Trash2, RotateCcw, Sparkles, Target, ListChecks,
} from 'lucide-react';
import {
  useQuest, todayKey, levelInfo, missionsForDay, missionCount, addXp, toggleCv, practiseInterview,
  answerScam, logApplication, updateApplication, removeApplication, BADGES, CV_ITEMS, INTERVIEW_QUESTIONS,
  SCAM_QUESTIONS,
} from '../lib/quest';

const ICONS = { footprints: Footprints, bookmark: Bookmark, 'file-check': FileCheck2, mic: Mic, shield: ShieldCheck, flame: Flame, calendar: CalendarDays, 'trending-up': TrendingUp };

const TABS = [
  { id: 'missions', label: 'Missions', icon: Target },
  { id: 'cv', label: 'CV Check', icon: ListChecks },
  { id: 'interview', label: 'Interview Drill', icon: Mic },
  { id: 'scam', label: 'Scam Spotter', icon: ShieldCheck },
  { id: 'apps', label: 'My Applications', icon: Send },
];

const STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected', 'No reply'];
const STATUS_STYLE = {
  Applied: 'bg-[#E8F0FE] text-[#1D4ED8]',
  Interview: 'bg-[#FFF3D6] text-[#8a5a00]',
  Offer: 'bg-[#E7F3EC] text-[#0F3D2E]',
  Rejected: 'bg-[#FFE9E3] text-[#B42318]',
  'No reply': 'bg-gray-100 text-gray-600',
};

const Quest = ({ onNavigate, tabRequest }) => {
  const state = useQuest();
  const [tab, setTab] = useState('missions');
  const day = todayKey();
  const missions = useMemo(() => missionsForDay(day), [day]);
  const level = levelInfo(state.xp || 0);
  const panelRef = useRef(null);

  useEffect(() => {
    if (tabRequest?.tab) setTab(tabRequest.tab);
  }, [tabRequest]);

  // Celebrate XP gains with a little pop.
  const prevXp = useRef(state.xp);
  const [burst, setBurst] = useState(null);
  useEffect(() => {
    if (state.xp > prevXp.current) {
      const gained = state.xp - prevXp.current;
      setBurst({ amount: gained, id: Date.now() });
      const t = setTimeout(() => setBurst(null), 1600);
      prevXp.current = state.xp;
      return () => clearTimeout(t);
    }
    prevXp.current = state.xp;
    return undefined;
  }, [state.xp]);

  // Auto-complete the day's missions when the real action has been done.
  useEffect(() => {
    missions.forEach((m) => {
      if (missionCount(state, m, day) >= m.target) {
        addXp('mission', `${day}:${m.id}`, m.xp, `Daily mission complete: ${m.label}`);
      }
    });
  }, [state, missions, day]);

  const badges = useMemo(() => BADGES.map((b) => ({ ...b, earned: b.test(state) })), [state]);
  const earnedCount = badges.filter((b) => b.earned).length;

  const cvDone = CV_ITEMS.filter((i) => state.cv[i.id]).length;
  const cvPct = Math.round((cvDone / CV_ITEMS.length) * 100);
  const interviewDone = INTERVIEW_QUESTIONS.filter((q) => state.interview[q.id]).length;
  const scamDone = SCAM_QUESTIONS.filter((q) => state.scam[q.id]).length;
  const apps = state.applications || [];
  const allMissionsDone = missions.every((m) => missionCount(state, m, day) >= m.target);

  const goToMission = (m) => {
    const tabFor = { cv: 'cv', apply: 'apps', interview: 'interview', scam: 'scam' };
    if (tabFor[m.id]) {
      setTab(tabFor[m.id]);
      setTimeout(() => panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    } else if (m.id === 'save') {
      onNavigate?.('jobs');
    } else if (m.id === 'read') {
      onNavigate?.('toolkit');
    }
  };

  /* ---------------- Scam Spotter state ---------------- */
  const [scamIndex, setScamIndex] = useState(0);
  const [scamPick, setScamPick] = useState(null);
  const [scamScore, setScamScore] = useState(0);
  const [scamFinished, setScamFinished] = useState(false);
  const scamQ = SCAM_QUESTIONS[scamIndex];

  const pickScam = (pick) => {
    if (scamPick !== null) return;
    setScamPick(pick);
    const correct = (pick === 'scam') === scamQ.isScam;
    if (correct) {
      setScamScore((s) => s + 1);
      answerScam(scamQ.id, true);
    }
  };
  const nextScam = () => {
    if (scamIndex + 1 >= SCAM_QUESTIONS.length) {
      setScamFinished(true);
    } else {
      setScamIndex((i) => i + 1);
      setScamPick(null);
    }
  };
  const restartScam = () => {
    setScamIndex(0);
    setScamPick(null);
    setScamScore(0);
    setScamFinished(false);
  };

  /* ---------------- Interview quick-fire state ---------------- */
  const [drillIndex, setDrillIndex] = useState(() => Math.floor(Math.random() * INTERVIEW_QUESTIONS.length));
  const [drillOpen, setDrillOpen] = useState(false);
  const [expanded, setExpanded] = useState({});
  const drillQ = INTERVIEW_QUESTIONS[drillIndex];
  const nextDrill = () => {
    setDrillIndex((i) => (i + 1) % INTERVIEW_QUESTIONS.length);
    setDrillOpen(false);
  };

  /* ---------------- Application log form ---------------- */
  const [appTitle, setAppTitle] = useState('');
  const [appEmployer, setAppEmployer] = useState('');
  const [appLink, setAppLink] = useState('');
  const [appSaved, setAppSaved] = useState(false);

  const submitApp = (e) => {
    e.preventDefault();
    if (!appTitle.trim()) return;
    logApplication({ title: appTitle.trim(), employer: appEmployer.trim(), link: appLink.trim() });
    setAppTitle('');
    setAppEmployer('');
    setAppLink('');
    setAppSaved(true);
    setTimeout(() => setAppSaved(false), 2500);
  };

  const recent = (state.log || []).slice(0, 8);

  return (
    <div className="rounded-3xl bg-white border-2 border-[#0F3D2E]/10 shadow-xl shadow-[#0F3D2E]/5 overflow-hidden">
      {/* Header */}
      <div className="relative bg-gradient-to-br from-[#0F3D2E] via-[#14523d] to-[#0B2E22] text-white p-5 sm:p-8 overflow-hidden">
        <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full bg-[#FFB81C]/20 blur-2xl" />
        <div className="absolute bottom-0 left-1/3 w-24 h-24 rounded-full bg-[#2E9E5B]/30 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div className="relative w-16 h-16 shrink-0 rounded-2xl bg-[#FFB81C] text-[#1a1a1a] flex flex-col items-center justify-center font-extrabold shadow-lg">
              <span className="text-[10px] uppercase tracking-widest leading-none">Level</span>
              <span className="text-3xl leading-none">{level.index + 1}</span>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#FFB81C] font-extrabold">Siyasebenza Quest</p>
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight truncate">{level.name} <span className="text-white/60 text-lg font-bold">· {level.en}</span></h3>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex-1 h-3 bg-white/15 rounded-full overflow-hidden max-w-xs">
                  <div className="h-full bg-gradient-to-r from-[#FFB81C] to-[#FFE08A] rounded-full transition-all duration-700" style={{ width: `${level.pct}%` }} />
                </div>
                <span className="text-sm font-bold text-white/90">{state.xp || 0} XP</span>
              </div>
              <p className="text-xs text-white/60 mt-1">
                {level.next ? `${level.toNext} XP to level ${level.index + 2}` : 'Top level reached — keep going!'}
              </p>
            </div>
          </div>
          <div className="flex gap-2.5">
            <div className="bg-white/10 border border-white/10 rounded-2xl px-4 py-3 text-center min-w-[84px]">
              <Flame className="w-5 h-5 text-[#FFB81C] mx-auto mb-1" />
              <div className="text-2xl font-extrabold leading-none">{state.streak?.count || 0}</div>
              <div className="text-[10px] uppercase tracking-wide text-white/60 font-bold mt-1">Day streak</div>
            </div>
            <div className="bg-white/10 border border-white/10 rounded-2xl px-4 py-3 text-center min-w-[84px]">
              <Trophy className="w-5 h-5 text-[#FFB81C] mx-auto mb-1" />
              <div className="text-2xl font-extrabold leading-none">{earnedCount}/{badges.length}</div>
              <div className="text-[10px] uppercase tracking-wide text-white/60 font-bold mt-1">Badges</div>
            </div>
          </div>
        </div>
        {burst && (
          <div key={burst.id} className="xp-pop absolute right-5 top-5 bg-[#FFB81C] text-[#1a1a1a] font-extrabold px-4 py-2 rounded-full shadow-lg">
            +{burst.amount} XP
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto px-3 sm:px-6 pt-4 pb-1 border-b border-gray-100 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-t-xl text-sm font-extrabold border-b-4 transition-colors ${
              tab === t.id ? 'border-[#FFB81C] text-[#0F3D2E] bg-[#FFF8E7]' : 'border-transparent text-gray-500 hover:text-[#0F3D2E]'
            }`}
          >
            <t.icon className="w-4 h-4" /> {t.label}
            {t.id === 'cv' && cvDone > 0 && <span className="text-[10px] bg-[#E7F3EC] text-[#0F3D2E] px-1.5 rounded-full">{cvDone}/{CV_ITEMS.length}</span>}
            {t.id === 'apps' && apps.length > 0 && <span className="text-[10px] bg-[#E7F3EC] text-[#0F3D2E] px-1.5 rounded-full">{apps.length}</span>}
          </button>
        ))}
      </div>

      <div ref={panelRef} className="p-5 sm:p-7">
        {/* ------------------------------ MISSIONS ------------------------------ */}
        {tab === 'missions' && (
          <div>
            <div className="flex items-center justify-between gap-3 mb-4">
              <h4 className="font-display text-2xl font-extrabold text-[#0F3D2E]">Today's missions</h4>
              <span className="text-xs font-bold text-gray-500">{day}</span>
            </div>
            {allMissionsDone ? (
              <div className="mb-5 rounded-2xl bg-[#E7F3EC] border-2 border-[#2E9E5B]/30 p-4 flex items-center gap-3">
                <Sparkles className="w-7 h-7 text-[#2E9E5B] shrink-0" />
                <div>
                  <p className="font-extrabold text-[#0F3D2E]">All 3 missions done — streak safe!</p>
                  <p className="text-sm text-[#0F3D2E]/70">Come back tomorrow for 3 new missions. You can still practise below.</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-600 mb-4">Do three real job-search actions today. Points only come from real steps — saving, checking, practising and applying.</p>
            )}

            <div className="grid gap-3">
              {missions.map((m) => {
                const count = missionCount(state, m, day);
                const done = count >= m.target;
                const pct = Math.min(100, Math.round((count / m.target) * 100));
                return (
                  <div key={m.id} className={`rounded-2xl border-2 p-4 flex items-center gap-4 transition-colors ${done ? 'border-[#2E9E5B]/40 bg-[#F3FAF5]' : 'border-[#0F3D2E]/10 bg-white'}`}>
                    <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${done ? 'bg-[#2E9E5B] text-white' : 'bg-[#FFF8E7] text-[#0F3D2E]'}`}>
                      {done ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6 opacity-40" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-extrabold leading-snug ${done ? 'text-[#0F3D2E] line-through decoration-[#2E9E5B]/50' : 'text-[#0F3D2E]'}`}>{m.label}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <div className="h-1.5 flex-1 max-w-[160px] bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-[#2E9E5B] rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs font-bold text-gray-500">{Math.min(count, m.target)}/{m.target} · +{m.xp} XP</span>
                      </div>
                    </div>
                    {!done && (
                      <button onClick={() => goToMission(m)} className="shrink-0 inline-flex items-center gap-1 bg-[#0F3D2E] hover:bg-[#0A2E22] text-white text-sm font-extrabold px-3.5 py-2.5 rounded-xl">
                        {m.cta} <ChevronRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Badges */}
            <div className="mt-7">
              <h5 className="font-extrabold text-[#0F3D2E] mb-3 flex items-center gap-2"><Trophy className="w-4 h-4" /> Badges</h5>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {badges.map((b) => {
                  const Icon = ICONS[b.icon] || Trophy;
                  return (
                    <div key={b.id} className={`rounded-2xl p-3 border-2 text-center ${b.earned ? 'border-[#FFB81C] bg-[#FFF8E7]' : 'border-gray-100 bg-gray-50 opacity-60'}`}>
                      <div className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center mb-2 ${b.earned ? 'bg-[#FFB81C] text-[#1a1a1a]' : 'bg-gray-200 text-gray-500'}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-extrabold text-[#0F3D2E] leading-tight">{b.label}</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">{b.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Momentum log */}
            <div className="mt-7">
              <h5 className="font-extrabold text-[#0F3D2E] mb-3">Your momentum</h5>
              {recent.length === 0 ? (
                <p className="text-sm text-gray-500 bg-gray-50 rounded-2xl p-4">Nothing logged yet. Start with a mission above — every step adds up.</p>
              ) : (
                <ul className="space-y-2">
                  {recent.map((l) => (
                    <li key={l.id} className="flex items-center gap-3 text-sm bg-gray-50 rounded-xl px-3.5 py-2.5">
                      <span className="w-2 h-2 rounded-full bg-[#2E9E5B] shrink-0" />
                      <span className="flex-1 text-gray-700 truncate">{l.label}</span>
                      <span className="font-extrabold text-[#0F3D2E] shrink-0">+{l.xp} XP</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* ------------------------------ CV CHECK ------------------------------ */}
        {tab === 'cv' && (
          <div id="cv-check">
            <div className="flex items-end justify-between gap-3 mb-2">
              <h4 className="font-display text-2xl font-extrabold text-[#0F3D2E]">CV strength check</h4>
              <span className="text-2xl font-extrabold text-[#0F3D2E]">{cvPct}%</span>
            </div>
            <div className="h-3 bg-gray-100 rounded-full overflow-hidden mb-4">
              <div className="h-full bg-gradient-to-r from-[#2E9E5B] to-[#FFB81C] rounded-full transition-all duration-500" style={{ width: `${cvPct}%` }} />
            </div>
            <p className="text-sm text-gray-600 mb-5">Tick what is already true on your CV. Each tick is +4 XP and tells you exactly what to fix. {cvDone} of {CV_ITEMS.length} done.</p>

            <ul className="space-y-2">
              {CV_ITEMS.map((item) => {
                const on = Boolean(state.cv[item.id]);
                return (
                  <li key={item.id}>
                    <button
                      onClick={() => toggleCv(item.id)}
                      aria-pressed={on}
                      className={`w-full text-left rounded-2xl border-2 p-4 flex items-start gap-3 transition-colors ${on ? 'border-[#2E9E5B]/40 bg-[#F3FAF5]' : 'border-[#0F3D2E]/10 bg-white hover:border-[#FFB81C]'}`}
                    >
                      <span className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border-2 ${on ? 'bg-[#2E9E5B] border-[#2E9E5B] text-white' : 'border-gray-300 text-transparent'}`}>
                        <CheckCircle2 className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className={`block font-bold ${on ? 'text-[#0F3D2E]' : 'text-gray-800'}`}>{item.label}</span>
                        <span className="block text-xs text-gray-500 mt-1">{item.tip}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {cvDone === CV_ITEMS.length && (
              <div className="mt-5 rounded-2xl bg-[#0F3D2E] text-white p-5">
                <p className="font-extrabold text-lg">CV Ready badge unlocked!</p>
                <p className="text-white/80 text-sm mt-1">Keep going with a free CV template and practical CV tips.</p>
                <button onClick={() => onNavigate?.('cv')} className="mt-3 inline-block bg-[#FFB81C] text-[#1a1a1a] font-extrabold px-5 py-2.5 rounded-full">Explore CV help</button>
              </div>
            )}
          </div>
        )}

        {/* --------------------------- INTERVIEW DRILL --------------------------- */}
        {tab === 'interview' && (
          <div id="interview-drill">
            <h4 className="font-display text-2xl font-extrabold text-[#0F3D2E] mb-1">Interview quick-fire</h4>
            <p className="text-sm text-gray-600 mb-4">Answer out loud first, then reveal a model answer. Practised {interviewDone} of {INTERVIEW_QUESTIONS.length} · +8 XP each.</p>

            <div className="rounded-2xl bg-[#0F3D2E] text-white p-5 mb-6 relative overflow-hidden">
              <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-[#FFB81C]/20 blur-xl" />
              <p className="text-[11px] uppercase tracking-widest text-[#FFB81C] font-extrabold mb-2">Question {drillIndex + 1} of {INTERVIEW_QUESTIONS.length}</p>
              <p className="font-display text-xl sm:text-2xl font-extrabold leading-snug relative">{drillQ.q}</p>
              <p className="text-white/70 text-sm mt-2 relative">Tip: {drillQ.tip}</p>
              {drillOpen && (
                <div className="mt-4 bg-white/10 rounded-xl p-4 text-sm leading-relaxed text-white/90 relative">{drillQ.answer}</div>
              )}
              <div className="flex flex-wrap gap-2 mt-4 relative">
                <button onClick={() => setDrillOpen((v) => !v)} className="bg-white/15 hover:bg-white/25 text-white font-bold px-4 py-2.5 rounded-xl text-sm">
                  {drillOpen ? 'Hide model answer' : 'Show model answer'}
                </button>
                <button
                  onClick={() => practiseInterview(drillQ.id)}
                  disabled={Boolean(state.interview[drillQ.id])}
                  className={`font-extrabold px-4 py-2.5 rounded-xl text-sm ${state.interview[drillQ.id] ? 'bg-[#2E9E5B] text-white' : 'bg-[#FFB81C] hover:bg-[#f0a900] text-[#1a1a1a]'}`}
                >
                  {state.interview[drillQ.id] ? 'Practised ✓' : 'I practised this (+8 XP)'}
                </button>
                <button onClick={nextDrill} className="ml-auto inline-flex items-center gap-1 text-white/80 hover:text-white font-bold text-sm px-2">
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {INTERVIEW_QUESTIONS.map((q, i) => {
                const done = Boolean(state.interview[q.id]);
                const open = Boolean(expanded[q.id]);
                return (
                  <div key={q.id} className={`rounded-2xl border-2 ${done ? 'border-[#2E9E5B]/30 bg-[#F3FAF5]' : 'border-[#0F3D2E]/10 bg-white'}`}>
                    <button onClick={() => setExpanded((e) => ({ ...e, [q.id]: !e[q.id] }))} className="w-full flex items-center gap-3 text-left p-4">
                      <span className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${done ? 'bg-[#2E9E5B] text-white' : 'bg-[#FFF8E7] text-[#0F3D2E]'}`}>{done ? '✓' : i + 1}</span>
                      <span className="flex-1 font-bold text-[#0F3D2E] text-sm sm:text-base">{q.q}</span>
                      <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                    </button>
                    {open && (
                      <div className="px-4 pb-4 pl-14">
                        <p className="text-xs text-gray-500 mb-2">{q.tip}</p>
                        <p className="text-sm text-gray-700 leading-relaxed bg-white rounded-xl p-3 border border-gray-100">{q.answer}</p>
                        <button
                          onClick={() => practiseInterview(q.id)}
                          disabled={done}
                          className={`mt-3 font-bold px-4 py-2 rounded-xl text-sm ${done ? 'bg-[#E7F3EC] text-[#0F3D2E]' : 'bg-[#0F3D2E] text-white hover:bg-[#0A2E22]'}`}
                        >
                          {done ? 'Practised ✓' : 'I practised this (+8 XP)'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ----------------------------- SCAM SPOTTER ----------------------------- */}
        {tab === 'scam' && (
          <div id="scam-spotter">
            <h4 className="font-display text-2xl font-extrabold text-[#0F3D2E] mb-1">Scam Spotter</h4>
            <p className="text-sm text-gray-600 mb-4">Real job or scam? Read the situation and choose. Correct answers earn +6 XP and teach you the warning signs. Spotted {scamDone} of {SCAM_QUESTIONS.length}.</p>

            {scamFinished ? (
              <div className="rounded-2xl bg-[#0F3D2E] text-white p-6 text-center">
                <Trophy className="w-10 h-10 text-[#FFB81C] mx-auto mb-2" />
                <p className="font-display text-2xl font-extrabold">You scored {scamScore} out of {SCAM_QUESTIONS.length}</p>
                <p className="text-white/75 text-sm mt-1">Remember: a real employer never asks you to pay for a job, and never asks for your PIN or OTP.</p>
                <button onClick={restartScam} className="mt-4 inline-flex items-center gap-2 bg-[#FFB81C] text-[#1a1a1a] font-extrabold px-5 py-2.5 rounded-full">
                  <RotateCcw className="w-4 h-4" /> Play again
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-[#0F3D2E]/10 bg-white p-5">
                <div className="flex items-center justify-between text-xs font-bold text-gray-500 mb-3">
                  <span>Situation {scamIndex + 1} of {SCAM_QUESTIONS.length}</span>
                  <span>Score: {scamScore}</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-4">
                  <div className="h-full bg-[#FFB81C] rounded-full transition-all" style={{ width: `${((scamIndex + (scamPick !== null ? 1 : 0)) / SCAM_QUESTIONS.length) * 100}%` }} />
                </div>
                <p className="text-lg font-bold text-[#0F3D2E] leading-snug mb-4">{scamQ.statement}</p>

                {scamPick === null ? (
                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => pickScam('scam')} className="rounded-2xl border-2 border-[#B42318]/30 bg-[#FFE9E3] hover:bg-[#ffd9d0] text-[#B42318] font-extrabold py-4 text-lg">
                      Scam
                    </button>
                    <button onClick={() => pickScam('legit')} className="rounded-2xl border-2 border-[#2E9E5B]/30 bg-[#E7F3EC] hover:bg-[#d6ecdd] text-[#0F3D2E] font-extrabold py-4 text-lg">
                      Legit
                    </button>
                  </div>
                ) : (
                  <div>
                    {(() => {
                      const correct = (scamPick === 'scam') === scamQ.isScam;
                      return (
                        <div className={`rounded-xl p-4 ${correct ? 'bg-[#E7F3EC] border-2 border-[#2E9E5B]/30' : 'bg-[#FFE9E3] border-2 border-[#B42318]/30'}`}>
                          <p className={`font-extrabold ${correct ? 'text-[#0F3D2E]' : 'text-[#B42318]'}`}>
                            {correct ? 'Correct!' : 'Not quite.'} This is {scamQ.isScam ? 'a scam' : 'legitimate'}.
                          </p>
                          <p className="text-sm text-gray-700 mt-1">{scamQ.explain}</p>
                        </div>
                      );
                    })()}
                    <button onClick={nextScam} className="mt-4 w-full inline-flex items-center justify-center gap-1 bg-[#0F3D2E] hover:bg-[#0A2E22] text-white font-extrabold py-3 rounded-xl">
                      {scamIndex + 1 >= SCAM_QUESTIONS.length ? 'See my score' : 'Next situation'} <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ------------------------------ APPLICATIONS ------------------------------ */}
        {tab === 'apps' && (
          <div id="log-application">
            <h4 className="font-display text-2xl font-extrabold text-[#0F3D2E] mb-1">My applications</h4>
            <p className="text-sm text-gray-600 mb-4">Keep track of every job you applied for. Logging one is +15 XP (up to 5 a day). Your log stays on this phone only.</p>

            <form onSubmit={submitApp} className="rounded-2xl bg-[#FFF8E7] border border-[#FFB81C]/40 p-4 mb-5 grid sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-bold text-[#0F3D2E]">Job title *</span>
                <input value={appTitle} onChange={(e) => setAppTitle(e.target.value)} required placeholder="e.g. Meter Reader" className="rounded-xl border-2 border-[#0F3D2E]/10 px-3 py-2.5 bg-white outline-none focus:border-[#0F3D2E]" />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-bold text-[#0F3D2E]">Employer</span>
                <input value={appEmployer} onChange={(e) => setAppEmployer(e.target.value)} placeholder="e.g. eThekwini Municipality" className="rounded-xl border-2 border-[#0F3D2E]/10 px-3 py-2.5 bg-white outline-none focus:border-[#0F3D2E]" />
              </label>
              <label className="flex flex-col gap-1 text-sm sm:col-span-2">
                <span className="font-bold text-[#0F3D2E]">Job link (optional)</span>
                <input value={appLink} onChange={(e) => setAppLink(e.target.value)} placeholder="https://..." className="rounded-xl border-2 border-[#0F3D2E]/10 px-3 py-2.5 bg-white outline-none focus:border-[#0F3D2E]" />
              </label>
              <div className="sm:col-span-2 flex items-center gap-3">
                <button type="submit" className="inline-flex items-center gap-2 bg-[#0F3D2E] hover:bg-[#0A2E22] text-white font-extrabold px-5 py-3 rounded-xl">
                  <Send className="w-4 h-4" /> Log application (+15 XP)
                </button>
                {appSaved && <span className="text-sm font-bold text-[#2E9E5B]">Logged — keep going!</span>}
              </div>
            </form>

            {apps.length === 0 ? (
              <p className="text-sm text-gray-500 bg-gray-50 rounded-2xl p-4">
                No applications logged yet. When you apply for a job on the board, tap <strong>"I applied"</strong> on the card and it will appear here.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {apps.map((a) => (
                  <li key={a.id} className="rounded-2xl border border-[#0F3D2E]/10 bg-white p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-extrabold text-[#0F3D2E] truncate">{a.title}</p>
                      <p className="text-sm text-gray-500 truncate">{a.employer || 'Employer not set'} · logged {a.date}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-extrabold px-2.5 py-1 rounded-lg ${STATUS_STYLE[a.status] || 'bg-gray-100 text-gray-600'}`}>{a.status}</span>
                      <select
                        value={a.status}
                        onChange={(e) => updateApplication(a.id, e.target.value)}
                        aria-label={`Update status for ${a.title}`}
                        className="rounded-xl border-2 border-[#0F3D2E]/10 px-2.5 py-2 text-sm bg-white outline-none focus:border-[#0F3D2E]"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                      {a.link && /^https?:\/\//i.test(a.link) && (
                        <a href={a.link} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-[#0F3D2E] underline underline-offset-2 px-1">Open</a>
                      )}
                      <button onClick={() => removeApplication(a.id)} aria-label={`Delete ${a.title}`} className="p-2 rounded-lg text-gray-400 hover:text-[#B42318] hover:bg-[#FFE9E3]">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Quest;

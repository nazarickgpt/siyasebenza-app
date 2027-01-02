import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, BookOpen, BriefcaseBusiness, Building2, CalendarDays, Check, ChevronDown, CloudSun,
  FileText, Gamepad2, Home as HomeIcon, MapPin, Search, ShieldCheck, Smartphone,
} from 'lucide-react';
import JobBoard from '../components/JobBoard';
import JobSwipe from '../components/JobSwipe';
import LocalGigs from '../components/LocalGigs';
import BusinessResources from '../components/BusinessResources';
import CalendarScreen from '../components/CalendarScreen';
import WeatherScreen from '../components/WeatherScreen';
import Digest from '../components/Digest';
import Quest from '../components/Quest';
import Toolkit from '../components/Toolkit';
import { useJobs, useDigest } from '../lib/jobs';
import { useWeather } from '../lib/weather';
import { useHolidayCalendar } from '../lib/calendar';
import { CV_ORDER_FORM_URL } from '../lib/cvOrder';
import { fetchApprovedGigs } from '../components/LocalGigs';
import { WHATSAPP_CV_ORDER, WHATSAPP_QUESTION, whatsappUrl } from '../lib/whatsapp';

const GREEN = '#0F3D2E';
const GOLD = '#FFB81C';
const TEMPLATE_FILES = [
  {
    title: 'Professional',
    note: 'For office, banking, retail and other experienced roles.',
    file: 'Siyasebenza-CV-Template-Professional',
  },
  {
    title: 'Graduate',
    note: 'For first-time job seekers and recent graduates.',
    file: 'Siyasebenza-CV-Template-Graduate',
  },
  {
    title: 'Trades',
    note: 'For practical, technical, driving and skilled-work roles.',
    file: 'Siyasebenza-CV-Template-Trades',
  },
];
const CV_SERVICES = [
  { name: 'Emergency CV', price: 'R30' },
  { name: 'Professional CV', price: 'R50' },
  { name: 'Complete Job Kit', price: 'R80' },
  { name: 'Career Transformation', price: 'R150' },
];
const CV_ADDONS = [
  { name: 'Job application', price: 'R20' },
  { name: 'Interview prep', price: 'R40' },
  { name: 'Reference letter', price: 'R30' },
  { name: 'Monthly job alerts', price: 'R50' },
];

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: HomeIcon },
  { id: 'jobs', label: 'Jobs', icon: BriefcaseBusiness },
  { id: 'business', label: 'Business', icon: Building2 },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'weather', label: 'Weather', icon: CloudSun },
  { id: 'quest', label: 'Quest', icon: Gamepad2 },
];

const LOCAL_DATA_KEYS = [
  'sya-quest-v1',
  'sya-digest-prefs-v1',
  'sya-reminders-v1',
  'sya-my-dates-v1',
  'sya-weather-v1',
  'sya-weather-v2',
  'sya-weather-area-v1',
  'sya-swipe-skipped-v1',
];

function SmallHeading({ eyebrow, title, detail }) {
  return (
    <div className="mb-4">
      {eyebrow && <p className="text-[10px] uppercase tracking-[0.18em] font-extrabold text-[#0F3D2E]/55">{eyebrow}</p>}
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight text-[#0F3D2E]">{title}</h1>
      {detail && <p className="text-sm text-[#3B4A44] mt-1 leading-relaxed">{detail}</p>}
    </div>
  );
}

function Header({ screen, onNavigate }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const go = (next) => {
    setMoreOpen(false);
    onNavigate(next);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0F3D2E] text-white shadow-md shadow-[#0A2E22]/15">
      <div className="max-w-3xl mx-auto h-14 px-3.5 sm:px-5 flex items-center gap-2">
        <button onClick={() => go('home')} className="flex items-center gap-2 min-w-0 text-left" aria-label="Siyasebenza Home">
          <span className="w-9 h-9 shrink-0 rounded-xl bg-[#FFB81C] text-[#0A2E22] font-display font-extrabold text-xl flex items-center justify-center">S</span>
          <span className="min-w-0 leading-tight">
            <span className="block font-display text-[15px] font-extrabold tracking-tight">Siyasebenza</span>
            <span className="block text-[9px] uppercase tracking-[0.16em] text-white/60">KwaMashu · KZN</span>
          </span>
        </button>

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => go('cv')}
            aria-current={screen === 'cv' ? 'page' : undefined}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-extrabold transition-colors ${screen === 'cv' ? 'bg-white text-[#0F3D2E]' : 'bg-[#FFB81C] hover:bg-[#ffd15c] text-[#1a1a1a]'}`}
          >
            <FileText className="w-4 h-4" /> CV Help
          </button>
          <div className="relative">
            <button
              onClick={() => setMoreOpen((open) => !open)}
              aria-expanded={moreOpen}
              aria-label="More sections"
              className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/15"
            >
              More <ChevronDown className={`w-3.5 h-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
            </button>
            {moreOpen && (
              <>
                <button className="fixed inset-0 z-40 cursor-default" aria-label="Close menu" onClick={() => setMoreOpen(false)} />
                <div className="absolute right-0 top-12 z-50 w-48 rounded-2xl border border-[#0F3D2E]/10 bg-white p-1.5 text-[#0F3D2E] shadow-xl">
                  <button onClick={() => go('digest')} className="w-full flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-bold hover:bg-[#E7F3EC]"><BookOpen className="w-4 h-4" /> Daily Digest</button>
                  <button onClick={() => go('toolkit')} className="w-full flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-bold hover:bg-[#E7F3EC]"><ShieldCheck className="w-4 h-4" /> Job Toolkit</button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

function BottomNav({ screen, onNavigate }) {
  const active = ['digest', 'toolkit', 'cv'].includes(screen) ? null : screen;
  return (
    <nav aria-label="Main navigation" className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#0A2E22]/[0.98] pb-[env(safe-area-inset-bottom)] text-white shadow-[0_-6px_20px_rgba(0,0,0,0.14)]">
      <div className="max-w-3xl mx-auto grid grid-cols-6">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const selected = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              aria-current={selected ? 'page' : undefined}
              className={`min-h-14 flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-bold transition-colors ${selected ? 'text-[#FFB81C]' : 'text-white/65 hover:text-white'}`}
            >
              <Icon className={`w-5 h-5 ${selected ? 'scale-110' : ''} transition-transform`} />
              {item.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function HomeScreen({ jobs, digest, onNavigate, onSearch, onJobAction, weatherApi }) {
  const [query, setQuery] = useState('');
  const submit = (event) => {
    event.preventDefault();
    onSearch(query);
  };

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-[1.6rem] bg-[#0F3D2E] p-5 sm:p-7 text-white shadow-lg shadow-[#0F3D2E]/10">
        <div className="absolute -right-14 -top-16 h-48 w-48 rounded-full bg-[#FFB81C]/15 blur-2xl" />
        <div className="absolute inset-0 hero-dots opacity-30" />
        <div className="relative">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#FFB81C]">
            <MapPin className="w-3 h-3" /> KwaMashu · Durban · KZN
          </div>
          <h1 className="font-display text-[2.15rem] sm:text-5xl font-extrabold leading-[1.02] tracking-tight mt-3">
            Thola umsebenzi.<br /><span className="text-[#FFB81C]">Uqale lapha.</span>
          </h1>
          <p className="mt-2 text-sm sm:text-base leading-relaxed text-white/75 max-w-xl">Find local work, keep track of important dates and get free job-search and CV resources.</p>
          <form onSubmit={submit} className="mt-4 rounded-2xl bg-white p-1.5 flex gap-1.5 shadow-lg">
            <label className="flex min-w-0 flex-1 items-center gap-2 pl-2.5">
              <Search className="w-4 h-4 shrink-0 text-[#0F3D2E]/55" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search jobs by role or area" aria-label="Search company jobs" className="h-10 min-w-0 w-full bg-transparent text-sm text-[#10231C] outline-none placeholder:text-[#0F3D2E]/45" />
            </label>
            <button type="submit" className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#FFB81C] px-3.5 text-sm font-extrabold text-[#1a1a1a] hover:bg-[#ffd15c]">Search <ArrowRight className="w-4 h-4" /></button>
          </form>
          <p className="mt-2 text-[11px] text-white/60">{jobs.length} current company listings · {digest?.generatedAt ? 'Refresh information in Digest' : 'Listing dates shown where available'}</p>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2.5">
        <button onClick={() => onNavigate('jobs')} className="rounded-2xl border border-[#0F3D2E]/10 bg-white p-4 text-left shadow-sm hover:border-[#FFB81C]">
          <BriefcaseBusiness className="w-5 h-5 text-[#0F3D2E]" />
          <span className="mt-2 block font-extrabold text-[#0F3D2E]">Jobs & local gigs</span>
          <span className="mt-0.5 block text-xs text-[#3B4A44]">Browse or review roles</span>
        </button>
        <button onClick={() => onNavigate('business')} className="rounded-2xl border border-[#0F3D2E]/10 bg-white p-4 text-left shadow-sm hover:border-[#FFB81C]">
          <Building2 className="w-5 h-5 text-[#0F3D2E]" />
          <span className="mt-2 block font-extrabold text-[#0F3D2E]">Business resources</span>
          <span className="mt-0.5 block text-xs text-[#3B4A44]">Free templates & guides</span>
        </button>
        <button onClick={() => onNavigate('calendar')} className="rounded-2xl border border-[#0F3D2E]/10 bg-white p-4 text-left shadow-sm hover:border-[#FFB81C]">
          <CalendarDays className="w-5 h-5 text-[#0F3D2E]" />
          <span className="mt-2 block font-extrabold text-[#0F3D2E]">Calendar</span>
          <span className="mt-0.5 block text-xs text-[#3B4A44]">Dates, deadlines & reminders</span>
        </button>
        <button onClick={() => onNavigate('weather')} className="rounded-2xl border border-[#0F3D2E]/10 bg-white p-4 text-left shadow-sm hover:border-[#FFB81C]">
          <CloudSun className="w-5 h-5 text-[#0F3D2E]" />
          <span className="mt-2 block font-extrabold text-[#0F3D2E]">Weather</span>
          <span className="mt-0.5 block text-xs text-[#3B4A44]">{weatherApi.area.name} forecast</span>
        </button>
        <button onClick={() => onNavigate('quest')} className="rounded-2xl border border-[#0F3D2E]/10 bg-white p-4 text-left shadow-sm hover:border-[#FFB81C]">
          <Gamepad2 className="w-5 h-5 text-[#0F3D2E]" />
          <span className="mt-2 block font-extrabold text-[#0F3D2E]">Career Quest</span>
          <span className="mt-0.5 block text-xs text-[#3B4A44]">Small steps, saved here</span>
        </button>
      </div>

      <button onClick={() => onNavigate('cv')} className="w-full rounded-2xl border-2 border-[#FFB81C] bg-[#FFF8E7] p-4 text-left shadow-sm hover:bg-[#fff3d3]">
        <span className="flex items-start justify-between gap-3">
          <span>
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#7A4D00]">Free templates or expert help</span>
            <span className="mt-1 block font-display text-lg font-extrabold text-[#0F3D2E]">Need a CV written for you?</span>
            <span className="mt-0.5 block text-xs text-[#3B4A44]">Paid CV services from R30 · target 2–3 hour turnaround</span>
          </span>
          <span className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFB81C] px-3 py-2 text-xs font-extrabold text-[#1a1a1a]">See options <ArrowRight className="w-3.5 h-3.5" /></span>
        </span>
      </button>

      <section className="rounded-2xl border border-[#0F3D2E]/10 bg-[#E7F3EC] p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F3D2E]"><Smartphone className="w-4 h-4" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-extrabold text-sm text-[#0F3D2E]">Your saved progress stays on this device</h2>
            <p className="text-xs leading-relaxed text-[#3B4A44] mt-0.5">Saved jobs, Quest progress, reminders and your preferences are stored in this browser. No account is needed.</p>
            <button onClick={onJobAction.clearDeviceData} className="mt-2 text-xs font-extrabold text-[#0F3D2E] underline underline-offset-2">Clear Siyasebenza data from this device</button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2.5">
        <button onClick={() => onNavigate('digest')} className="flex items-center justify-between gap-2 rounded-2xl bg-white border border-[#0F3D2E]/10 px-4 py-3.5 text-left hover:border-[#FFB81C]">
          <span><span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#0F3D2E]/55">More</span><span className="block text-sm font-extrabold text-[#0F3D2E]">Daily Digest</span></span><BookOpen className="w-4 h-4 text-[#0F3D2E]" />
        </button>
        <button onClick={() => onNavigate('toolkit')} className="flex items-center justify-between gap-2 rounded-2xl bg-white border border-[#0F3D2E]/10 px-4 py-3.5 text-left hover:border-[#FFB81C]">
          <span><span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#0F3D2E]/55">More</span><span className="block text-sm font-extrabold text-[#0F3D2E]">Job Toolkit</span></span><ShieldCheck className="w-4 h-4 text-[#0F3D2E]" />
        </button>
      </div>
    </div>
  );
}

function JobsScreen({ jobs, state, meta, reload, onNavigate, onOpenBrowse, jobAction, onActionConsumed }) {
  const [jobsView, setJobsView] = useState(jobAction ? 'company' : null);
  const [companyMode, setCompanyMode] = useState('browse');
  const viewChosenRef = useRef(Boolean(jobAction));

  useEffect(() => {
    if (jobAction) {
      viewChosenRef.current = true;
      setJobsView('company');
      setCompanyMode('browse');
    }
  }, [jobAction]);

  useEffect(() => {
    if (jobAction || viewChosenRef.current) return undefined;
    const controller = new AbortController();
    fetchApprovedGigs(controller.signal)
      .then((gigs) => {
        if (viewChosenRef.current) return;
        setJobsView(gigs.length > 0 ? 'local' : 'company');
      })
      .catch((error) => {
        if (error.name === 'AbortError' || viewChosenRef.current) return;
        setJobsView('company');
      });
    return () => controller.abort();
  }, [jobAction]);

  useEffect(() => {
    if (!jobAction || jobsView !== 'company' || companyMode !== 'browse') return;
    window.dispatchEvent(new CustomEvent(jobAction.event, { detail: jobAction.detail }));
    onActionConsumed();
  }, [jobAction, jobsView, companyMode, onActionConsumed]);

  const chooseBrowse = (filter = null) => {
    viewChosenRef.current = true;
    setJobsView('company');
    setCompanyMode('browse');
    onOpenBrowse(filter);
  };

  return (
    <div>
      <SmallHeading eyebrow="Jobs and work" title="Find your next opportunity" detail="Local gigs and a company-job board, with links to the original listing where available." />
      <div role="tablist" aria-label="Choose job source" className="grid grid-cols-2 gap-1 rounded-2xl bg-[#E7F3EC] p-1 mb-4">
        <button role="tab" aria-selected={jobsView === 'local'} onClick={() => { viewChosenRef.current = true; setJobsView('local'); }} className={`rounded-xl px-3 py-2.5 text-sm font-extrabold ${jobsView === 'local' ? 'bg-[#0F3D2E] text-white shadow-sm' : 'text-[#0F3D2E]/65'}`}>Local gigs</button>
        <button role="tab" aria-selected={jobsView === 'company'} onClick={() => { viewChosenRef.current = true; setJobsView('company'); }} className={`rounded-xl px-3 py-2.5 text-sm font-extrabold ${jobsView === 'company' ? 'bg-[#0F3D2E] text-white shadow-sm' : 'text-[#0F3D2E]/65'}`}>Company jobs</button>
      </div>

      {jobsView == null ? (
        <div className="rounded-2xl border border-[#0F3D2E]/10 bg-white p-6 text-sm text-gray-600" role="status">Loading jobs…</div>
      ) : jobsView === 'local' ? (
        <LocalGigs />
      ) : (
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="min-w-0">
              <p className="text-xs text-[#3B4A44]">Approved listings and public vacancies · {jobs.length} loaded</p>
            </div>
            <button onClick={reload} className="rounded-full border border-[#0F3D2E]/15 px-3 py-1.5 text-xs font-bold text-[#0F3D2E] hover:border-[#FFB81C]">Refresh</button>
          </div>
          <div role="tablist" aria-label="Company job view" className="inline-flex gap-1 rounded-xl border border-[#0F3D2E]/10 bg-white p-1 mb-3">
            <button role="tab" aria-selected={companyMode === 'browse'} onClick={() => setCompanyMode('browse')} className={`rounded-lg px-3 py-2 text-xs font-extrabold ${companyMode === 'browse' ? 'bg-[#0F3D2E] text-white' : 'text-[#0F3D2E]/65'}`}>Browse</button>
            <button role="tab" aria-selected={companyMode === 'swipe'} onClick={() => setCompanyMode('swipe')} className={`rounded-lg px-3 py-2 text-xs font-extrabold ${companyMode === 'swipe' ? 'bg-[#0F3D2E] text-white' : 'text-[#0F3D2E]/65'}`}>Swipe</button>
          </div>
          {companyMode === 'browse'
            ? <JobBoard jobs={jobs} state={state} meta={meta} onReload={reload} />
            : <JobSwipe jobs={jobs} onBrowse={(filter) => chooseBrowse(filter)} />}
          <p className="mt-3 text-[11px] leading-relaxed text-[#3B4A44]/70">The company board includes approved posts and public vacancies available to this site. Check each source advert for current details. Searching and applying at the source are free.</p>
        </div>
      )}
      <button onClick={() => onNavigate('toolkit')} className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F3D2E] underline underline-offset-2">Need the government application-form guide? Open Job Toolkit <ArrowRight className="w-3.5 h-3.5" /></button>
    </div>
  );
}

function CvHelpScreen({ onNavigate, onCvCheck }) {
  return (
    <div className="space-y-4">
      <SmallHeading eyebrow="CV options" title="Choose your CV support" detail="Use free self-serve resources, or request a professional CV written for you." />
      <div className="grid gap-2.5 sm:grid-cols-2">
        <a href="#free-cv" className="rounded-2xl border border-[#0F3D2E]/15 bg-white p-4 hover:border-[#FFB81C]">
          <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#0F3D2E]/60">Choice 1 · Free</span>
          <span className="mt-1 block font-display text-lg font-extrabold text-[#0F3D2E]">Free CV templates</span>
          <span className="mt-1 block text-xs text-[#3B4A44]">Download an editable template and use the free checklist.</span>
        </a>
        <a href="#paid-cv" className="rounded-2xl border-2 border-[#FFB81C] bg-[#FFF8E7] p-4 hover:bg-[#fff3d3]">
          <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#7A4D00]">Choice 2 · Paid</span>
          <span className="mt-1 block font-display text-lg font-extrabold text-[#0F3D2E]">Professional CV written for you</span>
          <span className="mt-1 block text-xs text-[#3B4A44]">Choose a service from R30, with optional job-search add-ons.</span>
        </a>
      </div>

      <section id="free-cv" className="scroll-mt-20 rounded-2xl border border-[#0F3D2E]/10 bg-white p-4">
        <div className="mb-3">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#0F3D2E]/55">Choice 1 · Free</p>
          <h2 className="font-display text-xl font-extrabold text-[#0F3D2E]">Free CV templates and checklist</h2>
          <p className="text-xs text-[#3B4A44] mt-0.5">Choose a Word version to edit, or open the PDF preview.</p>
        </div>
        <div className="mb-3 rounded-2xl bg-[#0F3D2E] p-4 text-white">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#FFB81C] text-[#0F3D2E] flex items-center justify-center shrink-0"><Check className="w-5 h-5" /></span>
            <div>
              <h3 className="font-extrabold">Check your CV before you apply</h3>
              <p className="text-sm text-white/75 mt-1">Use the free checklist to review your contact details, experience, skills and file format. Progress is saved on this device.</p>
              <button onClick={onCvCheck} className="mt-3 rounded-full bg-[#FFB81C] px-4 py-2 text-sm font-extrabold text-[#1a1a1a] hover:bg-[#ffd15c]">Open CV strength check</button>
            </div>
          </div>
        </div>
        <div className="space-y-2.5">
          {TEMPLATE_FILES.map((template) => (
            <article key={template.file} className="rounded-2xl border border-[#0F3D2E]/10 bg-[#FFFDF7] p-4">
              <h3 className="font-extrabold text-[#0F3D2E]">{template.title} CV</h3>
              <p className="text-xs text-[#3B4A44] mt-0.5">{template.note}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={`templates/${template.file}.docx`} download className="rounded-full bg-[#0F3D2E] px-3.5 py-2 text-xs font-extrabold text-white">Download Word · Free</a>
                <a href={`templates/${template.file}.pdf`} target="_blank" rel="noopener noreferrer" className="rounded-full border border-[#0F3D2E]/20 px-3.5 py-2 text-xs font-bold text-[#0F3D2E] hover:border-[#FFB81C]">View PDF</a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="paid-cv" className="scroll-mt-20 rounded-2xl border-2 border-[#FFB81C] bg-[#FFF8E7] p-4">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#7A4D00]">Choice 2 · Paid service</p>
        <h2 className="font-display text-xl font-extrabold text-[#0F3D2E] mt-1">Professional CV written for you</h2>
        <p className="text-sm leading-relaxed text-[#3B4A44] mt-1">Every paid CV order is written personally by Ndumiso, Siyasebenza’s founder, retail sales professional and former store/assistant manager. Each CV is tailored to your target job. This is a hands-on service, not a CV generator.</p>
        <p className="text-sm leading-relaxed text-[#3B4A44] mt-2">Pick the support that fits your job search. Optional services can be requested as add-ons.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {CV_SERVICES.map((service) => (
            <article key={service.name} className="flex items-center justify-between gap-3 rounded-xl border border-[#0F3D2E]/10 bg-white p-3">
              <h3 className="text-sm font-extrabold text-[#0F3D2E]">{service.name}</h3>
              <span className="shrink-0 font-display text-lg font-extrabold text-[#0F3D2E]">{service.price}</span>
            </article>
          ))}
        </div>
        <h3 className="mt-4 text-sm font-extrabold text-[#0F3D2E]">Optional add-ons</h3>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {CV_ADDONS.map((addon) => (
            <div key={addon.name} className="flex items-center justify-between gap-3 rounded-xl border border-[#0F3D2E]/10 bg-white/70 px-3 py-2">
              <span className="text-sm text-[#3B4A44]">{addon.name}</span>
              <span className="shrink-0 text-sm font-extrabold text-[#0F3D2E]">{addon.price}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 rounded-xl bg-white/70 p-3 text-xs leading-relaxed text-[#3B4A44]"><strong className="text-[#0F3D2E]">Turnaround:</strong> 2–3 hour target, same day where possible. Timing is not guaranteed and may vary.</p>
        <p className="mt-2 text-xs leading-relaxed text-[#3B4A44]">Orders and payment arrangements are handled manually with you. This site does not take automated payment.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href={whatsappUrl(WHATSAPP_CV_ORDER)} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-full bg-[#0F3D2E] px-4 py-2.5 text-sm font-extrabold text-white hover:bg-[#174f3d]">Order on WhatsApp</a>
          {CV_ORDER_FORM_URL ? (
            <a href={CV_ORDER_FORM_URL} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-full border border-[#0F3D2E]/20 bg-white px-4 py-2.5 text-sm font-extrabold text-[#0F3D2E] hover:border-[#FFB81C]">Request a paid CV service</a>
          ) : (
            <button type="button" disabled className="inline-flex cursor-not-allowed rounded-full bg-[#0F3D2E]/55 px-4 py-2.5 text-sm font-extrabold text-white">Order form link coming soon</button>
          )}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#3B4A44]">CV details are only used to write the CV and aren't shared.</p>
      </section>

      <section className="rounded-2xl border border-[#FFB81C]/60 bg-[#FFF8E7] p-4">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#7A4D00]">Applying for a public-service role?</p>
        <h2 className="font-display text-lg font-extrabold text-[#0F3D2E] mt-1">Get the Z83 application form</h2>
        <p className="text-xs leading-relaxed text-[#3B4A44] mt-1">Public-service vacancies commonly request a Z83 form. Always follow the instructions in the specific vacancy advert.</p>
        <a href="https://www.dpsa.gov.za/dpsa2g/documents/vacancies/editable%20Approved%20New%20Z83%20form%20Gazetted%206%20Nov%202020.pdf" target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex rounded-full bg-[#FFB81C] px-4 py-2 text-xs font-extrabold text-[#1a1a1a]">Open editable Z83 PDF</a>
      </section>

      <button onClick={() => onNavigate('toolkit')} className="w-full rounded-2xl border border-[#0F3D2E]/10 bg-white p-4 text-left hover:border-[#FFB81C]">
        <span className="block font-extrabold text-sm text-[#0F3D2E]">More application guidance</span>
        <span className="block text-xs text-[#3B4A44] mt-0.5">Documents, public-service applications, scams and worker resources.</span>
      </button>
    </div>
  );
}

function Home() {
  const { jobs, state: jobState, meta, reload } = useJobs();
  const digest = useDigest();
  const weatherApi = useWeather();
  const holidayState = useHolidayCalendar();
  const [screen, setScreen] = useState('home');
  const [questRequest, setQuestRequest] = useState(null);
  const [jobAction, setJobAction] = useState(null);

  const navigate = (next, options = {}) => {
    setScreen(next === 'cv' ? 'cv' : next);
    if (next === 'jobs' && screen === 'quest') {
      setJobAction({ event: 'sya:jobfilter', detail: { clearFilters: true }, id: Date.now() });
    }
    if (next === 'quest' && options.tab) setQuestRequest({ tab: options.tab, requestId: Date.now() });
    if (next !== screen) window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const searchJobs = (query) => {
    setJobAction({ event: 'sya:jobsearch', detail: { query: String(query || '').trim() }, id: Date.now() });
    navigate('jobs');
  };

  const openCompanyBrowse = (filter = null) => {
    if (filter) setJobAction({ event: 'sya:jobfilter', detail: filter, id: Date.now() });
  };

  const clearDeviceData = () => {
    const accepted = window.confirm('Clear Siyasebenza data saved in this browser? This removes saved jobs, Quest progress, personal dates and reminders, weather and Digest preferences, and skipped swipe jobs. This cannot be undone.');
    if (!accepted) return;
    try {
      LOCAL_DATA_KEYS.forEach((key) => window.localStorage.removeItem(key));
      window.location.reload();
    } catch (error) {
      window.alert('This browser did not allow Siyasebenza data to be cleared. Check its site-storage settings and try again.');
    }
  };

  return (
    <div className="sya-shell min-h-screen bg-[#FFFDF7] text-[#10231C] pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
      <Header screen={screen} onNavigate={navigate} />
      <main className="max-w-3xl mx-auto px-3.5 sm:px-5 pt-4 pb-6">
        {screen === 'home' && <HomeScreen jobs={jobs} digest={digest} onNavigate={navigate} onSearch={searchJobs} weatherApi={weatherApi} onJobAction={{ clearDeviceData }} />}
        {screen === 'jobs' && <JobsScreen jobs={jobs} state={jobState} meta={meta} reload={reload} onNavigate={navigate} onOpenBrowse={openCompanyBrowse} jobAction={jobAction} onActionConsumed={() => setJobAction(null)} />}
        {screen === 'business' && <BusinessResources />}
        {screen === 'calendar' && <div className="space-y-3"><SmallHeading eyebrow="Your dates" title="Calendar" detail="Public holidays, the job closing dates we know about, and your personal dates." /><CalendarScreen jobs={jobs} holidayState={holidayState} onRefreshJobs={reload} /></div>}
        {screen === 'weather' && <div className="space-y-3"><SmallHeading eyebrow="Plan your day" title="Weather" detail="A local forecast for Durban and surrounding areas." /><WeatherScreen weatherApi={weatherApi} /></div>}
        {screen === 'quest' && <div id="quest" className="space-y-3"><SmallHeading eyebrow="Small steps count" title="Career Quest" detail="Track your real job-search actions on this device. No account is needed." /><Quest onNavigate={navigate} tabRequest={questRequest} /></div>}
        {screen === 'cv' && <CvHelpScreen onNavigate={navigate} onCvCheck={() => navigate('quest', { tab: 'cv' })} />}
        {screen === 'digest' && <div className="space-y-3"><SmallHeading eyebrow="A daily snapshot" title="Job-search Digest" detail="See recent listings and source update details. Saved preferences stay on this device." /><Digest jobs={jobs} digest={digest} /></div>}
        {screen === 'toolkit' && <div className="space-y-3"><SmallHeading eyebrow="Free information" title="Job-seeker Toolkit" detail="Practical guides, official links and ways to check a vacancy before applying." /><Toolkit onNavigate={navigate} /></div>}
        <footer className="mt-6 text-center text-xs text-[#3B4A44]/75 space-y-1">
          <p>Questions? <a className="underline" href={whatsappUrl(WHATSAPP_QUESTION)} target="_blank" rel="noopener noreferrer">WhatsApp Siyasebenza</a></p>
          <p><a className="underline" href="mailto:Siyasebenza.careers@gmail.com">Siyasebenza.careers@gmail.com</a></p>
        </footer>
      </main>
      <BottomNav screen={screen} onNavigate={navigate} />
    </div>
  );
}

export default Home;

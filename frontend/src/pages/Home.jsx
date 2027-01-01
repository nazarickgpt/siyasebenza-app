import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  Flame,
  Gamepad2,
  GraduationCap,
  Mail,
  MapPin,
  MessageCircle,
  Newspaper,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  Wrench,
  Zap,
} from 'lucide-react';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import JobBoard from '../components/JobBoard';
import Digest from '../components/Digest';
import Quest from '../components/Quest';
import Toolkit from '../components/Toolkit';
import { useJobs, useDigest, isOpen, isNewJob, daysLeft, formatDay } from '../lib/jobs';
import { useQuest, levelInfo } from '../lib/quest';

const WA_NUMBER = '27653670112';
const WA_LINK = `https://wa.me/${WA_NUMBER}`;
const NAV = [
  { id: 'jobs', label: 'Jobs' },
  { id: 'digest', label: 'Digest' },
  { id: 'quest', label: 'Quest' },
  { id: 'toolkit', label: 'Toolkit' },
  { id: 'services', label: 'Services' },
  { id: 'templates', label: 'Templates' },
];

const SEARCH_HINTS = ['driver', 'clerk', 'admin officer', 'bursary', 'manager', 'remote'];
const QUICK_CHIPS = ['Clerk', 'Admin', 'Driver', 'Manager', 'Bursary', 'Remote'];

function scrollToSection(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ------------------------------------------------------------------ */
/* Small shared pieces                                                 */
/* ------------------------------------------------------------------ */

const SectionHead = ({ step, kicker, title, sub, dark = false }) => (
  <div className="mb-8 sm:mb-12 max-w-3xl">
    <div
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] mb-4 ${
        dark ? 'bg-white/10 text-[#FFB81C]' : 'bg-[#0F3D2E] text-[#FFB81C]'
      }`}
    >
      {step && <span className="text-white/60">{step}</span>}
      <span>{kicker}</span>
    </div>
    <h2
      className={`font-display text-3xl sm:text-4xl md:text-5xl font-extrabold leading-[1.05] mb-3 ${
        dark ? 'text-[#FFF8E7]' : 'text-[#0F3D2E]'
      }`}
    >
      {title}
    </h2>
    {sub && (
      <p className={`text-base sm:text-lg leading-relaxed ${dark ? 'text-white/75' : 'text-[#3B4A44]'}`}>{sub}</p>
    )}
  </div>
);

const MiniCv = ({ variant }) => {
  if (variant === 'graduate') {
    return (
      <div className="paper-lines relative w-40 h-52 bg-white rounded-lg shadow-lg border border-[#0F3D2E]/10 p-3 -rotate-2 group-hover:rotate-0 transition-transform duration-300">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-full bg-[#FFB81C]" />
          <div className="space-y-1">
            <div className="h-2 w-16 bg-[#0F3D2E] rounded" />
            <div className="h-1.5 w-12 bg-[#0F3D2E]/40 rounded" />
          </div>
        </div>
        <div className="h-1.5 w-14 bg-[#FFB81C] rounded mb-1.5" />
        <div className="space-y-1 mb-3">
          <div className="h-1.5 w-full bg-[#0F3D2E]/25 rounded" />
          <div className="h-1.5 w-5/6 bg-[#0F3D2E]/25 rounded" />
          <div className="h-1.5 w-4/6 bg-[#0F3D2E]/25 rounded" />
        </div>
        <div className="h-1.5 w-12 bg-[#FFB81C] rounded mb-1.5" />
        <div className="space-y-1">
          <div className="h-1.5 w-full bg-[#0F3D2E]/25 rounded" />
          <div className="h-1.5 w-3/4 bg-[#0F3D2E]/25 rounded" />
          <div className="h-1.5 w-5/6 bg-[#0F3D2E]/25 rounded" />
          <div className="h-1.5 w-2/3 bg-[#0F3D2E]/25 rounded" />
        </div>
      </div>
    );
  }
  if (variant === 'trades') {
    return (
      <div className="relative w-40 h-52 bg-white rounded-lg shadow-lg border border-[#0F3D2E]/10 overflow-hidden rotate-2 group-hover:rotate-0 transition-transform duration-300 flex">
        <div className="w-12 bg-[#0F3D2E] p-2 space-y-1.5">
          <div className="w-7 h-7 rounded bg-[#FFB81C] mx-auto mb-2" />
          <div className="h-1 w-full bg-white/40 rounded" />
          <div className="h-1 w-5/6 bg-white/40 rounded" />
          <div className="h-1 w-full bg-white/40 rounded" />
          <div className="h-1 w-2/3 bg-white/40 rounded" />
          <div className="h-1 w-full bg-[#FFB81C]/80 rounded mt-2" />
          <div className="h-1 w-4/5 bg-white/40 rounded" />
          <div className="h-1 w-full bg-white/40 rounded" />
        </div>
        <div className="flex-1 p-2.5 space-y-2">
          <div className="h-2 w-20 bg-[#0F3D2E] rounded" />
          <div className="h-1.5 w-14 bg-[#FFB81C] rounded" />
          <div className="flex flex-wrap gap-1 pt-1">
            <span className="h-3 w-8 rounded bg-[#E7F3EC]" />
            <span className="h-3 w-10 rounded bg-[#E7F3EC]" />
            <span className="h-3 w-6 rounded bg-[#E7F3EC]" />
            <span className="h-3 w-9 rounded bg-[#E7F3EC]" />
          </div>
          <div className="space-y-1 pt-1">
            <div className="h-1.5 w-full bg-[#0F3D2E]/20 rounded" />
            <div className="h-1.5 w-5/6 bg-[#0F3D2E]/20 rounded" />
            <div className="h-1.5 w-full bg-[#0F3D2E]/20 rounded" />
            <div className="h-1.5 w-3/4 bg-[#0F3D2E]/20 rounded" />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="relative w-40 h-52 bg-white rounded-lg shadow-lg border border-[#0F3D2E]/10 overflow-hidden -rotate-1 group-hover:rotate-0 transition-transform duration-300">
      <div className="h-10 bg-[#0F3D2E] px-3 flex items-center justify-between">
        <div className="h-2 w-16 bg-[#FFF8E7] rounded" />
        <div className="h-2 w-8 bg-[#FFB81C] rounded" />
      </div>
      <div className="p-3 space-y-2">
        <div className="h-1.5 w-12 bg-[#FFB81C] rounded" />
        <div className="space-y-1">
          <div className="h-1.5 w-full bg-[#0F3D2E]/25 rounded" />
          <div className="h-1.5 w-5/6 bg-[#0F3D2E]/25 rounded" />
          <div className="h-1.5 w-3/4 bg-[#0F3D2E]/25 rounded" />
        </div>
        <div className="h-1.5 w-12 bg-[#FFB81C] rounded" />
        <div className="space-y-1">
          <div className="h-1.5 w-full bg-[#0F3D2E]/25 rounded" />
          <div className="h-1.5 w-4/5 bg-[#0F3D2E]/25 rounded" />
          <div className="h-1.5 w-full bg-[#0F3D2E]/25 rounded" />
          <div className="h-1.5 w-2/3 bg-[#0F3D2E]/25 rounded" />
        </div>
        <div className="h-1.5 w-12 bg-[#FFB81C] rounded" />
        <div className="h-1.5 w-5/6 bg-[#0F3D2E]/25 rounded" />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Header + bottom nav                                                 */
/* ------------------------------------------------------------------ */

const Header = ({ active }) => {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return (
    <header
      className={`sticky top-0 z-40 bg-[#0F3D2E]/95 backdrop-blur-md text-white border-b border-white/10 transition-shadow ${
        scrolled ? 'shadow-lg shadow-[#0A2E22]/30' : ''
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex items-center gap-2.5 text-left"
          aria-label="Siyasebenza home"
        >
          <span className="w-9 h-9 rounded-xl bg-[#FFB81C] text-[#0A2E22] font-display font-extrabold text-xl flex items-center justify-center shadow-md">
            S
          </span>
          <span className="leading-tight">
            <span className="block font-display font-extrabold text-lg tracking-tight">Siyasebenza</span>
            <span className="block text-[10px] uppercase tracking-[0.2em] text-[#FFB81C]/90">KwaMashu · KZN</span>
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-1">
          {NAV.map((item) => (
            <button
              key={item.id}
              onClick={() => scrollToSection(item.id)}
              className={`px-3 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                active === item.id ? 'bg-white/15 text-[#FFB81C]' : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <button
          onClick={() => scrollToSection('order')}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#FFB81C] hover:bg-[#ffc94a] text-[#0A2E22] font-bold text-sm px-4 py-2 shadow-md transition-transform hover:-translate-y-0.5"
        >
          <FileText className="w-4 h-4" />
          Order CV
        </button>
      </div>
    </header>
  );
};

const BOTTOM_NAV = [
  { id: 'jobs', label: 'Jobs', icon: Briefcase },
  { id: 'digest', label: 'Digest', icon: Newspaper },
  { id: 'quest', label: 'Quest', icon: Gamepad2 },
  { id: 'toolkit', label: 'Toolkit', icon: Compass },
  { id: 'order', label: 'Order CV', icon: FileText },
];

const BottomNav = ({ active }) => (
  <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0A2E22]/97 backdrop-blur-md border-t border-white/10 pb-[env(safe-area-inset-bottom)]">
    <div className="grid grid-cols-5">
      {BOTTOM_NAV.map((item) => {
        const Icon = item.icon;
        const on = active === item.id;
        return (
          <button
            key={item.id}
            onClick={() => scrollToSection(item.id)}
            className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-[10px] font-semibold tracking-wide transition-colors ${
              on ? 'text-[#FFB81C]' : 'text-white/70'
            }`}
          >
            <Icon className={`w-5 h-5 ${on ? 'scale-110' : ''} transition-transform`} />
            {item.label}
          </button>
        );
      })}
    </div>
  </nav>
);

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

const Hero = ({ jobs, digest, onSearch }) => {
  const [query, setQuery] = useState('');
  const [hint, setHint] = useState(0);
  const openCount = jobs.length;
  const dateLabel = digest?.date ? formatDay(digest.date) : '';

  useEffect(() => {
    const t = setInterval(() => setHint((h) => (h + 1) % SEARCH_HINTS.length), 2400);
    return () => clearInterval(t);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    onSearch(query);
  };

  return (
    <section className="relative overflow-hidden bg-[#0F3D2E] text-[#FFF8E7]">
      <div className="absolute inset-0 hero-dots opacity-60" />
      <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#1E8E63]/40 blur-3xl animate-blob" />
      <div className="absolute top-10 right-[-80px] w-96 h-96 rounded-full bg-[#FFB81C]/20 blur-3xl animate-blob-delay" />
      <div className="absolute bottom-[-120px] left-1/3 w-72 h-72 rounded-full bg-[#2E9E5B]/30 blur-3xl animate-blob" />

      {/* floating stickers (desktop) */}
      <div className="hidden lg:block absolute right-10 top-24 z-10 animate-float">
        <div className="rotate-6 rounded-2xl bg-[#FFF8E7] text-[#0F3D2E] px-4 py-3 shadow-2xl border-2 border-[#FFB81C]">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F3D2E]/60">
            <Zap className="w-3.5 h-3.5 text-[#FFB81C]" /> Log an application
          </div>
          <div className="font-display font-extrabold text-2xl">+15 XP</div>
        </div>
      </div>
      <div className="hidden lg:block absolute left-8 bottom-28 z-10 animate-float-slow">
        <div className="-rotate-6 rounded-2xl bg-white/10 backdrop-blur border border-white/20 px-4 py-3 shadow-xl">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Flame className="w-4 h-4 text-[#FF6B4A]" /> Build your streak
          </div>
          <div className="text-xs text-white/70">Real steps, real momentum</div>
        </div>
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-20 sm:pb-24">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 pl-2 pr-4 py-1.5 text-xs sm:text-sm font-semibold text-white/85 mb-6 animate-fade-up">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-[#2E9E5B] opacity-75 animate-ping" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#4ADE80]" />
          </span>
          {openCount > 0 ? `${openCount} open jobs right now` : 'Checking today’s jobs'}
          {dateLabel && <span className="text-white/50">· updated {dateLabel}</span>}
        </div>

        <h1 className="font-display font-extrabold text-[2.6rem] leading-[0.98] sm:text-6xl md:text-7xl tracking-tight max-w-3xl animate-fade-up">
          Thola <span className="text-shine">umsebenzi.</span>
          <br />
          Uqale lapha.
        </h1>

        <p className="mt-5 sm:mt-6 text-base sm:text-xl text-white/80 max-w-2xl leading-relaxed animate-fade-up">
          Search vacancies from <strong className="text-white font-semibold">eThekwini Municipality</strong>,{' '}
          approved employer posts and open job feeds. The board is scheduled to refresh daily; check the original advert before you apply.
        </p>

        <form onSubmit={submit} className="mt-7 sm:mt-8 max-w-2xl animate-fade-up">
          <div className="flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl sm:rounded-full bg-white shadow-2xl shadow-black/20">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-[#0F3D2E]/50 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Try "${SEARCH_HINTS[hint]}" — job title, employer or area`}
                aria-label="Search jobs"
                className="w-full h-12 pl-12 pr-4 rounded-full bg-transparent text-[#10231C] placeholder:text-[#0F3D2E]/45 text-base outline-none focus:ring-2 focus:ring-[#FFB81C]"
              />
            </div>
            <button
              type="submit"
              className="h-12 px-6 rounded-full bg-[#FFB81C] hover:bg-[#ffc94a] text-[#0A2E22] font-extrabold text-base inline-flex items-center justify-center gap-2 transition-transform hover:-translate-y-0.5"
            >
              Find jobs <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs uppercase tracking-wider text-white/50 font-semibold mr-1">Quick search</span>
            {QUICK_CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setQuery(c);
                  onSearch(c);
                }}
                className="rounded-full border border-white/25 bg-white/5 hover:bg-[#FFB81C] hover:text-[#0A2E22] hover:border-[#FFB81C] text-white/90 text-sm font-semibold px-3.5 py-1.5 transition-colors"
              >
                {c}
              </button>
            ))}
          </div>
        </form>

        <div className="mt-8 flex flex-wrap items-center gap-3 animate-fade-up">
          <button
            onClick={() => scrollToSection('order')}
            className="inline-flex items-center gap-2 rounded-full border-2 border-white/30 hover:border-white px-5 py-2.5 font-bold text-sm transition-colors"
          >
            <FileText className="w-4 h-4" /> Need a CV? From R30
          </button>
          <button
            onClick={() => scrollToSection('quest')}
            className="inline-flex items-center gap-2 rounded-full text-[#FFB81C] hover:text-white px-2 py-2.5 font-bold text-sm transition-colors"
          >
            <Gamepad2 className="w-4 h-4" /> Play the career quest — earn XP for real steps
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* diagonal cut */}
      <div className="absolute bottom-0 inset-x-0 h-10 bg-[#FFFDF7] [clip-path:polygon(0_100%,100%_0,100%_100%)]" />
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Ticker + stats                                                      */
/* ------------------------------------------------------------------ */

const Ticker = ({ jobs }) => {
  const items = jobs.slice(0, 16);
  if (items.length === 0) return null;
  const row = (
    <div className="flex items-center gap-8 px-4">
      {items.map((j) => (
        <span key={j.id} className="inline-flex items-center gap-2 text-sm whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-[#FFB81C] shrink-0" />
          <span className="font-semibold text-[#FFF8E7]">{j.title}</span>
          <span className="text-white/50">· {j.employer}</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className="bg-[#0A2E22] border-y border-white/10 py-3 overflow-hidden marquee-mask">
      <div className="animate-marquee flex hover:[animation-play-state:paused]">
        {row}
        <div aria-hidden="true" className="flex items-center gap-8 px-4">
          {items.map((j) => (
            <span key={`${j.id}-dup`} className="inline-flex items-center gap-2 text-sm whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FFB81C] shrink-0" />
              <span className="font-semibold text-[#FFF8E7]">{j.title}</span>
              <span className="text-white/50">· {j.employer}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

const StatStrip = ({ stats }) => (
  <div className="relative z-20 -mt-6 px-4 sm:px-6">
    <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
      {stats.map((s) => (
        <div
          key={s.label}
          className="rounded-2xl bg-white border border-[#0F3D2E]/10 shadow-lg shadow-[#0F3D2E]/5 px-4 py-4 sm:px-5 sm:py-5"
        >
          <div className="flex items-center gap-2 text-[#0F3D2E]/60 text-xs font-bold uppercase tracking-wider mb-1">
            <s.icon className="w-4 h-4 text-[#FFB81C]" /> {s.label}
          </div>
          <div className="font-display font-extrabold text-3xl sm:text-4xl text-[#0F3D2E] leading-none">{s.value}</div>
          {s.note && <div className="text-xs text-[#3B4A44]/70 mt-1.5">{s.note}</div>}
        </div>
      ))}
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/* Services, add-ons, templates, steps                                 */
/* ------------------------------------------------------------------ */

const PACKAGES = [
  {
    tier: 'Tier 1',
    name: 'Emergency CV',
    price: 'R30',
    value: 'Emergency CV - R30',
    points: [
      'Basic professional CV (1–2 pages)',
      'ATS-friendly format',
      '2–3 hour turnaround, same day where possible',
      'PDF format',
      'Perfect for urgent applications',
    ],
  },
  {
    tier: 'Tier 2',
    name: 'Professional Package',
    price: 'R50',
    value: 'Professional Package - R50',
    featured: true,
    points: [
      'Professional CV (customised)',
      'Basic cover letter template',
      '2–3 hour turnaround, same day where possible',
      'PDF + Word formats',
      '1 revision included',
      'Best value for job seekers',
    ],
  },
  {
    tier: 'Tier 3',
    name: 'Complete Job Kit',
    price: 'R80',
    value: 'Complete Job Kit - R80',
    points: [
      'Professional CV',
      'Custom cover letter',
      'LinkedIn profile optimisation guide',
      'Indeed profile setup instructions',
      'Interview prep tips document',
      'Unlimited revisions (48hrs)',
    ],
  },
  {
    tier: 'Tier 4',
    name: 'Career Transformation',
    price: 'R150',
    value: 'Career Transformation - R150',
    points: [
      'Executive CV (2–3 pages)',
      'LinkedIn profile written & uploaded',
      'Indeed profile created',
      'Cover letter',
      '30-minute WhatsApp consultation',
      'Job search strategy document',
      '7-day support period',
    ],
  },
];

const ADDONS = [
  {
    icon: FileText,
    title: 'Job Application Assistant',
    price: 'R20/application',
    text: 'We apply on your behalf — Indeed, LinkedIn, PNet. Custom cover letter for each job. Confirmation screenshot sent.',
  },
  {
    icon: Briefcase,
    title: 'Interview Prep Pack',
    price: 'R40',
    text: 'Industry-specific interview questions with sample answers in English + Zulu. Professional attire guide. Mock interview via WhatsApp.',
  },
  {
    icon: Mail,
    title: 'Monthly Job Alerts',
    price: 'R50/month',
    text: 'Every Monday: 5–10 relevant job postings matched to your skills. Application deadline reminders. Direct links to apply.',
  },
  {
    icon: FileText,
    title: 'Reference Letter Writing',
    price: 'R30',
    text: 'Professional reference letter drafted for your supervisor to sign. Increases your chances of getting hired.',
  },
];

const TEMPLATES = [
  {
    variant: 'professional',
    icon: FileText,
    title: 'Professional Template',
    desc: 'Perfect for banking, admin, corporate positions. Clean, ATS-optimized, professional layout.',
    file: 'Siyasebenza-CV-Template-Professional',
  },
  {
    variant: 'graduate',
    icon: GraduationCap,
    title: 'Graduate Template',
    desc: 'Designed for fresh graduates and first-time job seekers. Highlights education and potential.',
    file: 'Siyasebenza-CV-Template-Graduate',
  },
  {
    variant: 'trades',
    icon: Wrench,
    title: 'Trades Template',
    desc: 'Skills-focused for security, driving, technical, retail positions. Emphasizes certifications.',
    file: 'Siyasebenza-CV-Template-Trades',
  },
];

const STEPS = [
  {
    n: '1',
    title: 'Fill the form',
    text: 'Tell us about your experience, skills, and the job you’re targeting. Takes 5 minutes.',
  },
  {
    n: '2',
    title: 'We create your CV',
    text: 'Our experts craft your professional CV using ATS-optimised templates. Typically ready in 2–3 hours, same day where possible.',
  },
  {
    n: '3',
    title: 'Review & apply',
    text: 'We send you the draft via WhatsApp. Make revisions if needed, then start applying!',
  },
];

/* ------------------------------------------------------------------ */
/* Home                                                                */
/* ------------------------------------------------------------------ */

const Home = () => {
  const { jobs, state, meta, reload } = useJobs();
  const digest = useDigest();
  const quest = useQuest();
  const level = levelInfo(quest.xp || 0);
  const [active, setActive] = useState('jobs');

  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    package: '',
    industry: '',
    experience: '',
    addons: '',
    details: '',
  });

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.package || !formData.experience) {
      return;
    }
    const lines = [
      '*New CV Order from Website*',
      '',
      '*Name:* ' + formData.fullName,
      '*Phone:* ' + formData.phone,
      '*Email:* ' + formData.email,
      '*Package:* ' + formData.package,
      '*Industry:* ' + formData.industry,
      '*Experience:* ' + formData.experience,
    ];
    if (formData.addons && formData.addons !== 'None') lines.push('*Add-ons:* ' + formData.addons);
    if (formData.details) lines.push('*Details:* ' + formData.details);
    const message = encodeURIComponent(lines.join('\n'));
    window.open(`https://wa.me/${WA_NUMBER}?text=${message}`, '_blank');
    setFormData({
      fullName: '',
      phone: '',
      email: '',
      package: '',
      industry: '',
      experience: '',
      addons: '',
      details: '',
    });
  };

  const choosePackage = (value) => {
    setFormData((prev) => ({ ...prev, package: value }));
    scrollToSection('order');
  };

  const goSearch = (query) => {
    const q = String(query || '').trim();
    window.dispatchEvent(new CustomEvent('sya:jobsearch', { detail: { query: q } }));
    scrollToSection('jobs');
  };

  const stats = useMemo(() => {
    const open = jobs.filter((j) => isOpen(j));
    const fresh = open.filter((j) => isNewJob(j));
    const closing = open.filter((j) => {
      const d = daysLeft(j);
      return d !== null && d >= 0 && d <= 7;
    });
    const sources = new Set(open.map((j) => j.sourceLabel || j.source || 'source'));
    return { open: open.length, fresh: fresh.length, closing: closing.length, sources: sources.size };
  }, [jobs]);

  const tickerJobs = useMemo(() => jobs.filter((j) => isOpen(j)), [jobs]);

  const statCards = [
    {
      label: 'Open jobs',
      value: stats.open,
      icon: Briefcase,
      note: state === 'loading' ? 'Loading today’s list…' : 'Live on the board right now',
    },
    {
      label: 'New today',
      value: digest?.newToday ?? stats.fresh,
      icon: Sparkles,
      note: 'Posted since yesterday’s refresh',
    },
    {
      label: 'Closing in 7 days',
      value: digest?.closingSoon ?? stats.closing,
      icon: Clock,
      note: 'Apply before the date passes',
    },
    {
      label: 'Sources checked',
      value: stats.sources,
      icon: ShieldCheck,
      note: 'Sources represented on the board',
    },
  ];

  // Scroll spy for header + mobile nav
  useEffect(() => {
    const ids = ['jobs', 'digest', 'quest', 'toolkit', 'services', 'templates', 'order'];
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY + 140;
        let current = ids[0];
        for (const id of ids) {
          const el = document.getElementById(id);
          if (el && el.offsetTop <= y) current = id;
        }
        setActive(current);
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#FFFDF7] text-[#10231C] pb-20 md:pb-0">
      <Header active={active} />

      <Hero jobs={tickerJobs} digest={digest} onSearch={goSearch} />
      <Ticker jobs={tickerJobs} />
      <StatStrip stats={statCards} />

      {/* ---------------- Jobs ---------------- */}
      <section id="jobs" className="scroll-mt-20 px-4 sm:px-6 pt-14 pb-16 sm:pt-20 sm:pb-24">
        <div className="max-w-6xl mx-auto">
          <SectionHead
            step="01"
            kicker="Job board"
            title="Search real jobs. Apply at the source."
            sub="Search, filter and save roles, then follow the source link to apply. Check the employer's advert for current requirements and closing dates. Searching the board is free."
          />
          <JobBoard jobs={jobs} state={state} meta={meta} onReload={reload} />
        </div>
      </section>

      {/* ---------------- Digest ---------------- */}
      <section id="digest" className="scroll-mt-20 px-4 sm:px-6 py-16 sm:py-24 bg-[#E7F3EC] relative overflow-hidden">
        <div className="absolute -right-24 top-10 w-72 h-72 rounded-full bg-[#FFB81C]/15 blur-3xl" />
        <div className="max-w-6xl mx-auto relative">
          <SectionHead
            step="02"
            kicker="Daily digest"
            title="One short brief. Every morning."
            sub="The jobs that are new today, the ones about to close, remote roles open to South Africa, and one tip worth knowing. Choose what you want to see — the digest remembers it on this phone."
          />
          <Digest jobs={jobs} digest={digest} />
        </div>
      </section>

      {/* ---------------- Quest ---------------- */}
      <section id="quest" className="scroll-mt-20 px-4 sm:px-6 py-16 sm:py-24 bg-[#0F3D2E] relative overflow-hidden">
        <div className="absolute inset-0 hero-dots opacity-40" />
        <div className="absolute -left-24 bottom-0 w-80 h-80 rounded-full bg-[#2E9E5B]/30 blur-3xl animate-blob" />
        <div className="max-w-6xl mx-auto relative">
          <SectionHead
            dark
            step="03"
            kicker="The quest"
            title="Job hunting, but it feels like a game."
            sub="You only earn XP for things that move your real search forward: saving jobs, logging applications you actually sent, fixing your CV, practising answers and learning to spot scams. Your progress is saved on this device — no account needed."
          />
          <Quest />
        </div>
      </section>

      {/* ---------------- Toolkit ---------------- */}
      <section id="toolkit" className="scroll-mt-20 px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-6xl mx-auto">
          <SectionHead
            step="04"
            kicker="SA job-seeker toolkit"
            title="What every South African job seeker should know."
            sub="Documents you need, the official portals worth checking, the minimum wage, UIF, free youth programmes and how to smell a scam. Tap a card to open it."
          />
          <Toolkit />
        </div>
      </section>

      {/* ---------------- Services ---------------- */}
      <section id="services" className="scroll-mt-20 px-4 sm:px-6 py-16 sm:py-24 bg-[#E7F3EC]">
        <div className="max-w-6xl mx-auto">
          <SectionHead
            step="05"
            kicker="CV services"
            title="A clear, professional CV — from R30."
            sub="Professional CV services at prices that work for you. Pick a package and it will be pre-selected in the order form below."
          />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {PACKAGES.map((p) => (
              <div
                key={p.name}
                className={`relative rounded-3xl bg-white p-5 sm:p-6 flex flex-col border-2 transition-all duration-300 hover:-translate-y-1.5 ${
                  p.featured
                    ? 'border-[#FFB81C] shadow-xl shadow-[#FFB81C]/15'
                    : 'border-[#0F3D2E]/10 hover:border-[#FFB81C]/60 hover:shadow-lg'
                }`}
              >
                {p.featured && (
                  <span className="absolute -top-3 left-5 rounded-full bg-[#FFB81C] text-[#0A2E22] text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 shadow">
                    Most popular
                  </span>
                )}
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#0F3D2E]/50 mb-1">
                  {p.tier}
                </span>
                <h3 className="font-display text-2xl font-extrabold text-[#0F3D2E]">{p.name}</h3>
                <div className="flex items-end gap-2 my-3">
                  <span className="font-display text-4xl font-extrabold text-[#0F3D2E] leading-none">{p.price}</span>
                  <span className="text-xs text-[#3B4A44]/70 mb-1">once-off</span>
                </div>
                <ul className="space-y-2.5 flex-1 mb-5">
                  {p.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2 text-sm text-[#2A3B34]">
                      <CheckCircle2 className="w-4 h-4 text-[#2E9E5B] shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => choosePackage(p.value)}
                  className="w-full rounded-full bg-[#0F3D2E] hover:bg-[#14523d] text-white font-bold text-sm py-3 transition-colors"
                >
                  Order this — {p.price}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Add-ons ---------------- */}
      <section className="px-4 sm:px-6 py-16 sm:py-24 bg-[#FFFDF7]">
        <div className="max-w-6xl mx-auto">
          <SectionHead kicker="Add-ons" title="Extra help when you need it." sub="Boost your job search success." />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ADDONS.map((a) => (
              <div
                key={a.title}
                className="rounded-2xl bg-white border-l-4 border-[#FFB81C] border-y border-r border-y-[#0F3D2E]/10 border-r-[#0F3D2E]/10 p-5 hover:translate-x-1 transition-transform duration-300 hover:shadow-lg"
              >
                <a.icon className="w-8 h-8 text-[#FFB81C] mb-3" />
                <h3 className="font-display font-extrabold text-lg text-[#0F3D2E] leading-tight">{a.title}</h3>
                <div className="text-xl font-extrabold text-[#0F3D2E] my-1.5">{a.price}</div>
                <p className="text-sm text-[#3B4A44] leading-relaxed">{a.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Templates ---------------- */}
      <section id="templates" className="scroll-mt-20 px-4 sm:px-6 py-16 sm:py-24 bg-[#E7F3EC]">
        <div className="max-w-6xl mx-auto">
          <SectionHead
            step="06"
            kicker="Free templates"
            title="Start with a CV template — free."
            sub="Three designs that get you noticed. Download the Word file, fill it in, and save it as a PDF before you apply."
          />
          <div className="grid sm:grid-cols-3 gap-5">
            {TEMPLATES.map((t) => (
              <div
                key={t.title}
                className="group rounded-3xl bg-white border border-[#0F3D2E]/10 overflow-hidden hover:-translate-y-1.5 transition-all duration-300 hover:shadow-xl flex flex-col"
              >
                <div className="relative h-64 bg-gradient-to-br from-[#0F3D2E] to-[#1E6B4F] flex items-center justify-center overflow-hidden">
                  <div className="absolute inset-0 hero-dots opacity-50" />
                  <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-[#FFB81C]/20 blur-2xl" />
                  <div className="relative">
                    <MiniCv variant={t.variant} />
                  </div>
                  <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur text-white text-[11px] font-bold px-2.5 py-1">
                    <t.icon className="w-3.5 h-3.5 text-[#FFB81C]" /> {t.variant === 'graduate' ? 'Graduate' : t.variant === 'trades' ? 'Trades' : 'Professional'}
                  </div>
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <h3 className="font-display text-xl font-extrabold text-[#0F3D2E] mb-1.5">{t.title}</h3>
                  <p className="text-sm text-[#3B4A44] leading-relaxed mb-5 flex-1">{t.desc}</p>
                  <div className="flex flex-col gap-2">
                    <a
                      href={`templates/${t.file}.docx`}
                      download
                      className="w-full text-center bg-[#0F3D2E] hover:bg-[#14523d] text-white font-bold px-4 py-3 rounded-full text-sm transition-colors"
                    >
                      Download Word template (free)
                    </a>
                    <a
                      href={`templates/${t.file}.pdf`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full text-center border-2 border-[#0F3D2E]/20 text-[#0F3D2E] hover:bg-[#E7F3EC] font-semibold px-4 py-2 rounded-full text-sm transition-colors"
                    >
                      View PDF
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- How it works ---------------- */}
      <section className="px-4 sm:px-6 py-16 sm:py-24 bg-[#FFFDF7]">
        <div className="max-w-6xl mx-auto">
          <SectionHead kicker="How it works" title="Your CV in 3 easy steps." sub="Get your professional CV in 3 easy steps." />
          <div className="grid md:grid-cols-3 gap-5 relative">
            {STEPS.map((s, i) => (
              <div key={s.n} className="relative rounded-3xl bg-white border border-[#0F3D2E]/10 p-6 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-14 h-14 bg-[#FFB81C] text-[#0A2E22] rounded-2xl flex items-center justify-center text-3xl font-extrabold shadow-md font-display">
                    {s.n}
                  </div>
                  {i < STEPS.length - 1 && (
                    <ArrowRight className="hidden md:block w-6 h-6 text-[#FFB81C] absolute -right-3 top-10 z-10" />
                  )}
                </div>
                <h3 className="font-display text-2xl font-extrabold text-[#0F3D2E] mb-2">{s.title}</h3>
                <p className="text-[#3B4A44] leading-relaxed">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Order ---------------- */}
      <section id="order" className="scroll-mt-20 px-4 sm:px-6 py-16 sm:py-24 bg-[#0F3D2E] relative overflow-hidden">
        <div className="absolute inset-0 hero-dots opacity-40" />
        <div className="absolute -right-20 top-10 w-80 h-80 rounded-full bg-[#FFB81C]/20 blur-3xl animate-blob" />
        <div className="max-w-5xl mx-auto relative">
          <div className="grid lg:grid-cols-[1fr_1.2fr] gap-8 lg:gap-10 items-start">
            <div className="text-[#FFF8E7] lg:sticky lg:top-24">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[#FFB81C] mb-4">
                07 · Order
              </div>
              <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold leading-[1.05] mb-4">
                Order your CV now.
              </h2>
              <p className="text-white/80 text-base sm:text-lg leading-relaxed mb-6">
                Start your job search journey today. Fill this in and it opens WhatsApp with your order ready to send
                to <strong className="text-white">+27 65 367 0112</strong>.
              </p>
              <ul className="space-y-3 text-sm text-white/85">
                <li className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-[#FFB81C] shrink-0" /> 2–3 hour turnaround, same day where possible
                </li>
                <li className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#FFB81C] shrink-0" /> Review your details in WhatsApp before sending
                </li>
                <li className="flex items-center gap-2.5">
                  <Trophy className="w-4 h-4 text-[#FFB81C] shrink-0" /> Your quest level: {level.name} · {quest.xp || 0} XP
                </li>
              </ul>
              <a
                href={`${WA_LINK}?text=${encodeURIComponent('Sawubona! I need help with my CV')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-[#0A2E22] font-extrabold px-5 py-3 text-sm shadow-lg transition-transform hover:-translate-y-0.5"
              >
                <MessageCircle className="w-5 h-5" /> Chat on WhatsApp instead
              </a>
            </div>

            <div className="rounded-3xl bg-[#FFFDF7] p-5 sm:p-8 shadow-2xl shadow-black/25 border border-white/10">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Igama Lakho Eliphelele / Full Name *</Label>
                    <Input
                      id="fullName"
                      value={formData.fullName}
                      onChange={(e) => handleInputChange('fullName', e.target.value)}
                      required
                      className="border-2 border-[#0F3D2E]/15 bg-white focus:border-[#0F3D2E]"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">WhatsApp Number *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="0XX XXX XXXX"
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      required
                      className="border-2 border-[#0F3D2E]/15 bg-white focus:border-[#0F3D2E]"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    required
                    className="border-2 border-[#0F3D2E]/15 bg-white focus:border-[#0F3D2E]"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label htmlFor="package">Khetha Iphakeji / Select Package *</Label>
                    <Select value={formData.package} onValueChange={(value) => handleInputChange('package', value)} required>
                      <SelectTrigger id="package" className="border-2 border-[#0F3D2E]/15 bg-white focus:border-[#0F3D2E]">
                        <SelectValue placeholder="Choose a package..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Emergency CV - R30">Emergency CV - R30</SelectItem>
                        <SelectItem value="Professional Package - R50">Professional Package - R50</SelectItem>
                        <SelectItem value="Complete Job Kit - R80">Complete Job Kit - R80</SelectItem>
                        <SelectItem value="Career Transformation - R150">Career Transformation - R150</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="industry">Industry/Field *</Label>
                    <Input
                      id="industry"
                      placeholder="e.g., Security, Retail, Admin, IT"
                      value={formData.industry}
                      onChange={(e) => handleInputChange('industry', e.target.value)}
                      required
                      className="border-2 border-[#0F3D2E]/15 bg-white focus:border-[#0F3D2E]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label htmlFor="experience">Years of Experience *</Label>
                    <Select value={formData.experience} onValueChange={(value) => handleInputChange('experience', value)} required>
                      <SelectTrigger id="experience" className="border-2 border-[#0F3D2E]/15 bg-white focus:border-[#0F3D2E]">
                        <SelectValue placeholder="Select..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Entry Level / Matric Graduate">Entry Level / Matric Graduate</SelectItem>
                        <SelectItem value="1-3 years">1-3 years</SelectItem>
                        <SelectItem value="3-5 years">3-5 years</SelectItem>
                        <SelectItem value="5-10 years">5-10 years</SelectItem>
                        <SelectItem value="10+ years">10+ years</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="addons">Additional Services (Optional)</Label>
                    <Select value={formData.addons} onValueChange={(value) => handleInputChange('addons', value)}>
                      <SelectTrigger id="addons" className="border-2 border-[#0F3D2E]/15 bg-white focus:border-[#0F3D2E]">
                        <SelectValue placeholder="None" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="None">None</SelectItem>
                        <SelectItem value="Job Application Assistant (+R20/app)">Job Application Assistant (+R20/app)</SelectItem>
                        <SelectItem value="Interview Prep Pack (+R40)">Interview Prep Pack (+R40)</SelectItem>
                        <SelectItem value="Monthly Job Alerts (+R50/month)">Monthly Job Alerts (+R50/month)</SelectItem>
                        <SelectItem value="Reference Letter (+R30)">Reference Letter (+R30)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="details">Tell Us About Yourself (Optional)</Label>
                  <Textarea
                    id="details"
                    placeholder="Any specific requirements or information we should know..."
                    value={formData.details}
                    onChange={(e) => handleInputChange('details', e.target.value)}
                    className="border-2 border-[#0F3D2E]/15 bg-white focus:border-[#0F3D2E] min-h-28"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-full bg-[#FFB81C] hover:bg-[#ffc94a] text-[#0A2E22] font-extrabold text-lg py-4 inline-flex items-center justify-center gap-2 shadow-lg transition-transform hover:-translate-y-0.5"
                >
                  <Phone className="w-5 h-5" /> Send to WhatsApp
                </button>
                <p className="text-center text-xs text-[#3B4A44]/70">
                  Opens WhatsApp with your order filled in. Nothing is sent until you press send there.
                </p>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Footer ---------------- */}
      <footer className="bg-[#0A2E22] text-white pt-16 pb-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-3 gap-10 mb-10">
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <span className="w-9 h-9 rounded-xl bg-[#FFB81C] text-[#0A2E22] font-display font-extrabold text-xl flex items-center justify-center">
                  S
                </span>
                <span className="font-display font-extrabold text-2xl text-[#FFB81C]">Siyasebenza</span>
              </div>
              <p className="text-white/70 leading-relaxed text-sm">
                Professional CV services and a daily job board for KwaMashu and surrounding areas. We help you get hired
                faster with ATS-optimised CVs, honest job leads and job search support.
              </p>
            </div>

            <div>
              <h3 className="font-display text-lg font-extrabold text-[#FFB81C] mb-4">Quick links</h3>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {[
                  ['jobs', 'Jobs board'],
                  ['digest', 'Daily digest'],
                  ['quest', 'Career quest'],
                  ['toolkit', 'Job-seeker toolkit'],
                  ['services', 'Our services'],
                  ['templates', 'CV templates'],
                  ['order', 'Order now'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => scrollToSection(id)}
                    className="text-left text-white/70 hover:text-[#FFB81C] transition-colors py-1"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-display text-lg font-extrabold text-[#FFB81C] mb-4">Contact us</h3>
              <div className="space-y-3 text-sm text-white/75">
                <a
                  href={WA_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 hover:text-[#FFB81C]"
                >
                  <Phone className="w-4 h-4 text-[#FFB81C] shrink-0" /> WhatsApp: +27 65 367 0112
                </a>
                <a href="mailto:Siyasebenza.careers@gmail.com" className="flex items-center gap-3 hover:text-[#FFB81C]">
                  <Mail className="w-4 h-4 text-[#FFB81C] shrink-0" /> Siyasebenza.careers@gmail.com
                </a>
                <div className="flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-[#FFB81C] shrink-0" /> Serving KwaMashu, Inanda, Ntuzuma
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 pt-6 text-xs text-white/50 space-y-2">
            <p>
              Job listings come from eThekwini Municipality, the KZN Government e-Recruitment portal, Remotive and
              approved listings submitted through the Siyasebenza employer form. Every listing links to its original
              source. We never charge for a job lead.
            </p>
            <p>© 2027 Siyasebenza. Helping KwaMashu thola umsebenzi.</p>
          </div>
        </div>
      </footer>

      {/* WhatsApp floating button */}
      <a
        href={`${WA_LINK}?text=${encodeURIComponent('Sawubona! I need help with my CV')}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Siyasebenza on WhatsApp"
        className="fixed bottom-24 md:bottom-8 right-4 md:right-8 z-50 w-14 h-14 md:w-16 md:h-16 bg-[#25D366] text-white rounded-full flex items-center justify-center shadow-2xl shadow-black/30 hover:scale-110 transition-transform animate-pulse-ring"
      >
        <MessageCircle className="w-7 h-7 md:w-8 md:h-8" />
      </a>

      <BottomNav active={active} />
    </div>
  );
};

export default Home;

import React, { useState } from 'react';
import {
  IdCard, FileText, Landmark, Banknote, ShieldAlert, Smartphone, Briefcase, ExternalLink, CheckCircle2,
  ChevronDown, GraduationCap, Building2, Globe2,
} from 'lucide-react';
import { useQuest, markRead } from '../lib/quest';

const LINKS = {
  dpsaZ83: 'https://www.dpsa.gov.za/dpsa2g/documents/vacancies/editable%20Approved%20New%20Z83%20form%20Gazetted%206%20Nov%202020.pdf',
  dpsaCircular: 'https://www.dpsa.gov.za/newsroom/psvc/',
  kznPortal: 'https://www.eservices.gov.za/eRecruitmentCitizenKZN/Vacancy/BrowseVacancy/1',
  ethekwini: 'https://www.durban.gov.za/page/jobs',
  nmw: 'https://www.labour.gov.za/minister-of-employment-and-labour-meth-increases-the-statutory-national-minimum-wage-to-r30-23-per-hour',
  nmwGazette: 'https://www.gov.za/sites/default/files/gcis_document/202602/54075rg11941gon7083.pdf',
  uif: 'https://www.gov.za/services/services-residents/world-work/uif/uif-unemployment-benefits',
  uifOnline: 'https://uifonline.labour.gov.za/uifOnline',
  sayouth: 'https://sayouth.mobi/',
  yes: 'https://www.yes4youth.co.za/',
  scamWarning: 'https://www.gov.za/news/media-statements/health-warns-public-job-scam-11-jul-2023',
  linkedin: 'https://www.linkedin.com/jobs/search/?location=South%20Africa',
  indeed: 'https://za.indeed.com/',
  pnet: 'https://www.pnet.co.za/',
  careerjunction: 'https://www.careerjunction.co.za/',
  careers24: 'https://www.careers24.com/',
};

const CARDS = [
  {
    id: 'documents',
    icon: IdCard,
    title: 'Your document pack',
    tag: 'Start here',
    body: (
      <>
        <p>Prepare a <strong>CV</strong>, identity or work-permit details, and any relevant qualification certificates. Requirements vary by position.</p>
        <p>Check each advert before submitting certified copies: some employers ask for them only if shortlisted. Ask people before listing them as references, and share documents only through a verified channel.</p>
      </>
    ),
    links: [],
  },
  {
    id: 'z83',
    icon: FileText,
    title: 'Government jobs need a Z83 form',
    tag: 'Public service',
    body: (
      <>
        <p>National and provincial public-service posts generally ask for the <strong>latest Z83 application form</strong> (effective from 1 January 2021) and a CV. Follow the advert's instructions about supporting documents and certified copies.</p>
        <p>Fill in and sign the form as required and include the <strong>reference number</strong>. Check the advert for how to submit. The DPSA publishes vacancy circulars regularly.</p>
      </>
    ),
    links: [
      ['Download the editable Z83 (PDF)', LINKS.dpsaZ83],
      ['Latest DPSA vacancy circular', LINKS.dpsaCircular],
    ],
  },
  {
    id: 'local',
    icon: Building2,
    title: 'Durban and KZN government vacancies',
    tag: 'Local',
    body: (
      <>
        <p><strong>eThekwini Municipality</strong> advertises its own vacancies through its online careers portal. Check the original portal for the latest listings.</p>
        <p><strong>KwaZulu-Natal Provincial Government</strong> departments and public entities advertise on the S'thesha Waya-Waya e-Recruitment portal. Register for a free account, then apply for the post using its reference number.</p>
      </>
    ),
    links: [
      ['eThekwini Municipality jobs', LINKS.ethekwini],
      ['KZN e-Recruitment portal', LINKS.kznPortal],
    ],
  },
  {
    id: 'nmw',
    icon: Banknote,
    title: 'What is the minimum wage?',
    tag: 'Your rights',
    body: (
      <>
        <p>From <strong>1 March 2026</strong> the national minimum wage is <strong>R30,23 for each ordinary hour worked</strong>. It applies to most workers, including farm and domestic workers.</p>
        <p>The rate is reviewed every year. The new rate is usually announced in February and takes effect on 1 March, so check the Department of Employment and Labour website before you sign a contract.</p>
      </>
    ),
    links: [
      ['Department of Employment and Labour: minimum wage', LINKS.nmw],
      ['National Minimum Wage gazette (2026)', LINKS.nmwGazette],
    ],
  },
  {
    id: 'uif',
    icon: Landmark,
    title: 'If you lose your job: claim UIF',
    tag: 'Your rights',
    body: (
      <>
        <p>The Unemployment Insurance Fund (UIF) pays short-term benefits when you lose your job. Apply <strong>as soon as you become unemployed</strong> — or within six months of your employment ending.</p>
        <p>Benefit claims are now done on the UIF's online portal (uifonline.labour.gov.za) or at your nearest Labour Centre. The UIF call centre is <strong>0800 030 007</strong>.</p>
      </>
    ),
    links: [
      ['UIF unemployment benefits: how it works', LINKS.uif],
      ['UIF online claims portal', LINKS.uifOnline],
    ],
  },
  {
    id: 'sayouth',
    icon: Smartphone,
    title: 'Free help for youth aged 18–34',
    tag: 'Free',
    body: (
      <>
        <p><strong>SA Youth (sayouth.mobi)</strong> is a free, zero-rated platform with jobs, learnerships, work experience and youth programmes near you. You need to be 18–34 with a South African ID (or refugee ID / work permit).</p>
        <p>You can also call the SA Youth guides toll-free on <strong>0800 72 72 72</strong>, Monday to Friday, 9am–4:30pm.</p>
      </>
    ),
    links: [['SA Youth (sayouth.mobi)', LINKS.sayouth]],
  },
  {
    id: 'yes',
    icon: GraduationCap,
    title: 'Get work experience with YES',
    tag: 'Youth',
    body: (
      <>
        <p>The <strong>Youth Employment Service (YES)</strong> places unemployed young people in paid, 12-month work experiences with partner companies. Many big employers — banks, retailers and mines — advertise their YES placements on their careers pages.</p>
        <p>Search "YES" or "youth" on the employer's careers page, or visit the official YES website to see how the programme works.</p>
      </>
    ),
    links: [['YES (Youth Employment Service)', LINKS.yes]],
  },
  {
    id: 'scams',
    icon: ShieldAlert,
    title: 'Never pay for a job',
    tag: 'Stay safe',
    body: (
      <>
        <p>Government departments do not charge job-application fees. Requests to pay a recruiter for a job, background check, training, uniform or a "shortlist push" are warning signs: verify independently before paying.</p>
        <p>Never share your <strong>PIN or OTP</strong> with anyone. If you are asked to pay, keep the messages as evidence and report it to the police (10111) or the Department of Employment and Labour.</p>
      </>
    ),
    links: [['Government warning on job scams', LINKS.scamWarning]],
  },
  {
    id: 'boards',
    icon: Globe2,
    title: 'The big job boards — apply there',
    tag: 'Search wider',
    body: (
      <>
        <p>We do not copy LinkedIn, Indeed or PNet listings — their rules do not allow it. Use this site to see local and government jobs, then search the big boards for everything else. Every job on our board links you straight to the original page to apply.</p>
        <div className="flex flex-wrap gap-2 pt-1">
          {[['LinkedIn', LINKS.linkedin], ['Indeed', LINKS.indeed], ['PNet', LINKS.pnet], ['CareerJunction', LINKS.careerjunction], ['Careers24', LINKS.careers24]].map(([name, href]) => (
            <a key={name} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full border-2 border-[#0F3D2E]/15 hover:border-[#FFB81C] px-3.5 py-1.5 text-sm font-bold text-[#0F3D2E]">
              {name} <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ))}
        </div>
      </>
    ),
    links: [],
  },
  {
    id: 'cv',
    icon: Briefcase,
    title: 'CV rules that get you shortlisted',
    tag: 'CV',
    body: (
      <>
        <p>Keep it to <strong>1–2 pages</strong>. Put your name, the job you want, phone, email and area at the top. Newest job first. Use numbers in your bullet points: "helped 60+ customers a day" beats "good with customers".</p>
        <p>Copy the main words from the job advert into your skills section, check your spelling, and save it as a PDF with your name in the file name. Use the CV strength check to see what to fix.</p>
      </>
    ),
    links: [],
  },
];

const Toolkit = ({ onNavigate }) => {
  const state = useQuest();
  const [open, setOpen] = useState({ documents: true });

  const toggle = (id) => setOpen((o) => ({ ...o, [id]: !o[id] }));

  return (
    <div className="grid md:grid-cols-2 gap-4 items-start">
      {CARDS.map((card) => {
        const isOpen = Boolean(open[card.id]);
        const read = Boolean(state.read && state.read[card.id]) || (state.awards || {})[`read:${card.id}`];
        return (
          <div key={card.id} className={`rounded-2xl border-2 bg-white transition-all ${isOpen ? 'border-[#0F3D2E]/20 shadow-lg shadow-[#0F3D2E]/5' : 'border-[#0F3D2E]/10'}`}>
            <button onClick={() => toggle(card.id)} className="w-full flex items-center gap-3 p-4 text-left" aria-expanded={isOpen}>
              <span className="w-11 h-11 rounded-2xl bg-[#FFF8E7] text-[#0F3D2E] flex items-center justify-center shrink-0">
                <card.icon className="w-5 h-5" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[10px] uppercase tracking-widest font-extrabold text-[#FFB81C]">{card.tag}</span>
                <span className="block font-display text-lg font-extrabold text-[#0F3D2E] leading-tight">{card.title}</span>
              </span>
              {read && <CheckCircle2 className="w-5 h-5 text-[#2E9E5B] shrink-0" />}
              <ChevronDown className={`w-5 h-5 text-gray-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
              <div className="px-4 pb-4 sm:pl-[4.25rem]">
                <div className="text-sm text-gray-700 leading-relaxed space-y-2">{card.body}</div>
                {card.id === 'cv' && (
                  <button onClick={() => onNavigate?.('quest', { tab: 'cv' })} className="mt-3 text-sm font-bold text-[#0F3D2E] underline underline-offset-2">Open CV strength check</button>
                )}
                {card.links.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {card.links.map(([label, href]) => (
                      <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full bg-[#E7F3EC] hover:bg-[#d6ecdd] text-[#0F3D2E] px-3.5 py-1.5 text-xs font-extrabold">
                        {label} <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                )}
                {!read && (
                  <button onClick={() => markRead(card.id, card.title)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0F3D2E] bg-[#FFB81C] hover:bg-[#f0a900] px-4 py-2 rounded-full">
                    Got it (+3 XP)
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default Toolkit;

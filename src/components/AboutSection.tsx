import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  FileDown,
  Github,
  Linkedin,
  Mail,
} from 'lucide-react';
import aboutStudioImg from '../assets/images/about_studio_monograph_1798711294903.jpg';
import { LiquidButton } from './LiquidButton';
import { MagneticWrap } from './MagneticWrap';
import { SocialIcon } from './SocialIcons';
import { CONTACT_WHATSAPP_DISPLAY, CONTACT_WHATSAPP_URL } from '../data/portfolio';
import { playHover, playPress, playTick } from '../utils/sound';

interface AboutSectionProps {
  onOpenCV: () => void;
  onStartProject: (reference?: string) => void;
}

interface PhilosophyChapter {
  id: string;
  index: string;
  tabTitle: string;
  tabSub: string;
  headline: string;
  body: string;
  proofLabel: string;
  proofItems: string;
  accent: string;
  motif: 'network' | 'layers' | 'shield' | 'compass';
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const MARQUEE_PHRASES = [
  'Praise Masunga',
  'Chinhoyi, Zimbabwe',
  'Offline-First Android',
  'Full-Stack Web Platforms',
  'Applied Cryptography',
  'Cultural Strategy Games',
  'Remote Worldwide',
];

const PROOF_LEDGER = [
  { figure: '12+', caption: 'Shipped apps and web platforms' },
  { figure: '3', caption: 'Ventures led in Zimbabwe and remote' },
  { figure: '4', caption: 'Target runtimes: Android, Wear OS, Linux, Web' },
  { figure: 'UTC+2', caption: 'Central Africa Time with direct response' },
];

const CHAPTERS: PhilosophyChapter[] = [
  {
    id: 'offline-first',
    index: '01',
    tabTitle: 'Offline-first by instinct',
    tabSub: 'Built for real networks',
    headline: 'Software should never stall the moment a signal drops.',
    body:
      'Building from Zimbabwe sharpens engineering discipline. Every mobile app and portal is architected so core workflows stay fast locally, sync cleanly when connectivity returns, and stay lean on everyday devices—giving users everywhere a noticeably snappier experience.',
    proofLabel: 'In practice',
    proofItems: 'AirLink · WordVerse · ORIA · Tsoro',
    accent: '#FB923C',
    motif: 'network',
  },
  {
    id: 'ownership',
    index: '02',
    tabTitle: 'Full-stack ownership',
    tabSub: 'One accountable engineer',
    headline: 'From interface craft to database schema and launch.',
    body:
      'Instead of splitting context across handoffs, I design tactile interfaces in Jetpack Compose, React, and Next.js, wire resilient backends with Firebase, Supabase, and PostgreSQL, and ship production builds ready for real traffic—so the vision stays intact all the way to release.',
    proofLabel: 'In practice',
    proofItems: 'Mitchell College · GlobeDk Academy · Wils Hotel Supreme',
    accent: '#A78BFA',
    motif: 'layers',
  },
  {
    id: 'security',
    index: '03',
    tabTitle: 'Security without friction',
    tabSub: 'Private by architecture',
    headline: 'Strong cryptography that feels effortless to use.',
    body:
      'Privacy and integrity are structural decisions, not last-minute patches. Whether exchanging encrypted folders peer-to-peer with ECDH P-256 and AES-256-GCM or safeguarding user journals and role-based dashboards, sensitive data is protected directly inside the workflow.',
    proofLabel: 'In practice',
    proofItems: 'AirLink P2P Encryption · ORIA Keystore · PayYigi PIN Flows',
    accent: '#38BDF8',
    motif: 'shield',
  },
  {
    id: 'cadence',
    index: '04',
    tabTitle: 'Direct founder cadence',
    tabSub: 'Clear milestones, fast shipping',
    headline: 'No agency layers—just steady, visible progress.',
    body:
      'When you hire or collaborate with me, you speak directly with the person writing the architecture and shipping the builds. Expect transparent scoping, regular check-ins over WhatsApp or email, clean source documentation, and software built to be maintained after handover.',
    proofLabel: 'In practice',
    proofItems: 'Welfare Trust of Zimbabwe · Appixia Softwares · Campus Market',
    accent: '#34D399',
    motif: 'compass',
  },
];

const VENTURES = [
  {
    name: 'Campus Market',
    role: 'Founder & CEO',
    summary:
      'Student marketplace connecting university communities across Zimbabwe on Android and web.',
    period: '2025 – Present',
    href: 'https://campusmarket.co.zw',
    domain: 'campusmarket.co.zw',
  },
  {
    name: 'Appixia Softwares',
    role: 'Founder · Tech & Web Dev',
    summary:
      'B2B software agency delivering web platforms, custom systems, and infrastructure brand positioning.',
    period: '2025 – Present',
    href: 'https://appixiasoftwares.co.zw',
    domain: 'appixiasoftwares.co.zw',
  },
  {
    name: 'PraiseTechzw',
    role: 'Lead Software Engineer',
    summary:
      'Independent studio crafting offline-first mobile apps, encrypted desktop tools, and institutional portals.',
    period: 'Chinhoyi, ZW & Remote',
    href: 'https://github.com/PraiseTechzw',
    domain: 'github.com/PraiseTechzw',
  },
];

function getChinhoyiTime(): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Harare',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '';
  }
}

const ChapterMotif: React.FC<{ kind: PhilosophyChapter['motif']; color: string }> = ({
  kind,
  color,
}) => {
  switch (kind) {
    case 'network':
      return (
        <svg viewBox="0 0 120 84" fill="none" className="h-16 w-24 shrink-0" aria-hidden="true">
          <circle cx="20" cy="44" r="7" stroke={color} strokeWidth="1.5" strokeOpacity="0.85" />
          <circle cx="60" cy="20" r="9" stroke={color} strokeWidth="1.5" strokeOpacity="0.95" />
          <circle cx="100" cy="48" r="7" stroke={color} strokeWidth="1.5" strokeOpacity="0.7" />
          <circle cx="60" cy="68" r="5" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.35" />
          <path
            d="M27 40L52 25M69 24L94 43M27 47L55 65M65 65L93 52"
            stroke={color}
            strokeWidth="1.2"
            strokeDasharray="3 4"
            strokeOpacity="0.5"
          />
        </svg>
      );
    case 'layers':
      return (
        <svg viewBox="0 0 120 84" fill="none" className="h-16 w-24 shrink-0" aria-hidden="true">
          <path d="M60 12L104 32L60 52L16 32L60 12Z" stroke={color} strokeWidth="1.5" strokeOpacity="0.9" />
          <path d="M22 44L60 61L98 44" stroke={color} strokeWidth="1.4" strokeOpacity="0.55" />
          <path d="M28 56L60 71L92 56" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.32" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 120 84" fill="none" className="h-16 w-24 shrink-0" aria-hidden="true">
          <path
            d="M60 10L92 22V44C92 61 78 71 60 76C42 71 28 61 28 44V22L60 10Z"
            stroke={color}
            strokeWidth="1.5"
            strokeOpacity="0.88"
          />
          <rect x="49" y="40" width="22" height="16" rx="3" stroke={color} strokeWidth="1.4" strokeOpacity="0.7" />
          <path d="M53 40V34C53 30 56 27 60 27C64 27 67 30 67 34V40" stroke="#FFFFFF" strokeWidth="1.3" strokeOpacity="0.55" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 120 84" fill="none" className="h-16 w-24 shrink-0" aria-hidden="true">
          <circle cx="60" cy="42" r="28" stroke={color} strokeWidth="1.4" strokeOpacity="0.6" />
          <circle cx="60" cy="42" r="18" stroke="#FFFFFF" strokeWidth="1.1" strokeOpacity="0.22" strokeDasharray="3 4" />
          <path d="M60 18L66 42L60 66L54 42L60 18Z" stroke={color} strokeWidth="1.4" strokeOpacity="0.92" />
          <circle cx="60" cy="42" r="2.5" fill={color} />
        </svg>
      );
  }
};

export const AboutSection: React.FC<AboutSectionProps> = ({
  onOpenCV,
  onStartProject,
}) => {
  const [activeChapterId, setActiveChapterId] = useState<string>(CHAPTERS[0].id);
  const [imgFailed, setImgFailed] = useState(false);
  const [localTime, setLocalTime] = useState<string>(() => getChinhoyiTime());

  useEffect(() => {
    const tick = () => setLocalTime(getChinhoyiTime());
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const activeChapter = CHAPTERS.find((c) => c.id === activeChapterId) ?? CHAPTERS[0];

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative overflow-hidden bg-[var(--band-bg)] text-[var(--band-ink-muted)] scroll-mt-20"
    >
      {/* Subtle architectural marquee ribbon dividing showcase and monograph */}
      <div
        className="about-marquee-wrap overflow-hidden border-y border-white/[0.08] py-3.5 select-none"
        aria-hidden="true"
      >
        <div className="about-marquee-track items-center gap-8 text-[12px] font-medium tracking-[0.14em] uppercase text-[#9E97C2]">
          {[...MARQUEE_PHRASES, ...MARQUEE_PHRASES].map((phrase, idx) => (
            <span key={`${phrase}-${idx}`} className="inline-flex items-center gap-8 whitespace-nowrap">
              <span>{phrase}</span>
              <span className="text-[#FB923C]/70">·</span>
            </span>
          ))}
        </div>
      </div>

      {/* Quiet ambient atmospheric depth */}
      <div
        className="pointer-events-none absolute inset-x-0 top-16 h-[560px] bg-[radial-gradient(45%_55%_at_80%_28%,rgba(234,88,12,0.11),transparent_68%),radial-gradient(48%_58%_at_18%_42%,rgba(109,40,217,0.16),transparent_68%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-[1220px] px-6 py-16 sm:py-24 space-y-16 sm:space-y-24">
        {/* ACT I — Asymmetric Editorial Spread */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          {/* Left Typographic Narrative */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, ease: EASE_OUT }}
            className="lg:col-span-7 flex flex-col justify-between gap-8"
          >
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#B6B0D4]">
                <span className="font-mono font-semibold uppercase tracking-[0.16em] text-[#FB923C]">
                  About Praise Masunga
                </span>
                <span aria-hidden="true" className="text-white/25">
                  ·
                </span>
                <span>Chinhoyi, Zimbabwe</span>
              </div>

              <h2
                id="about-heading"
                className="font-display font-extrabold text-white leading-[1.04] tracking-[-0.032em]"
                style={{ fontSize: 'clamp(2.2rem, 4.2vw, 3.55rem)' }}
              >
                Software built for{' '}
                <span className="relative inline-block whitespace-nowrap">
                  real constraints
                  <svg
                    viewBox="0 0 280 14"
                    fill="none"
                    className="pointer-events-none absolute -bottom-1.5 left-0 h-3 w-full text-[#FB923C]"
                    aria-hidden="true"
                  >
                    <motion.path
                      d="M3 10C76 3 190 2.5 277 8.5"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      whileInView={{ pathLength: 1, opacity: 1 }}
                      viewport={{ once: true, amount: 0.5 }}
                      transition={{ duration: 0.7, delay: 0.2, ease: EASE_OUT }}
                    />
                  </svg>
                </span>
                , shipped to last.
              </h2>

              <div className="space-y-4 text-[15.5px] sm:text-[16.5px] leading-[1.72] text-[#C8C2E4] max-w-[60ch]">
                <p>
                  <strong className="font-semibold text-white">Praise Masunga</strong> (known
                  online as <strong className="font-semibold text-white">PraiseTechzw</strong>) is
                  a software engineer and product builder crafting systems shaped by how people
                  actually work—limited bandwidth, everyday phones, and organisations that need
                  dependable tools over short-lived hype.
                </p>
                <p>
                  From encrypted peer-to-peer file sharing (
                  <span className="text-white/95">AirLink</span>) and offline-first learning (
                  <span className="text-white/95">WordVerse</span>,{' '}
                  <span className="text-white/95">ORIA</span>,{' '}
                  <span className="text-white/95">Tsoro</span>) to production web portals for
                  schools, trusts, and growing businesses, the craft unites thoughtful design with
                  resilient engineering.
                </p>
              </div>
            </div>

            {/* Clean Action Row */}
            <div className="space-y-5 pt-2">
              <div className="flex flex-wrap items-center gap-3.5">
                <MagneticWrap strength={0.16}>
                  <LiquidButton
                    variant="gold"
                    surface="band"
                    onClick={() => {
                      playPress();
                      onStartProject('About Praise Masunga');
                    }}
                    className="px-6 py-3 text-sm whitespace-nowrap shrink-0"
                  >
                    <span>Start a Project</span>
                    <ArrowRight className="liquid-accent-icon h-4 w-4" aria-hidden="true" />
                  </LiquidButton>
                </MagneticWrap>

                <a
                  href={CONTACT_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playTick()}
                  aria-label={`Chat with Praise Masunga on WhatsApp (${CONTACT_WHATSAPP_DISPLAY})`}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/[0.08] px-5 py-2.5 text-sm font-semibold text-emerald-200 transition-colors hover:border-emerald-400/65 hover:bg-emerald-500/[0.15] hover:text-white whitespace-nowrap shrink-0"
                >
                  <SocialIcon platform="whatsapp" className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>WhatsApp · {CONTACT_WHATSAPP_DISPLAY}</span>
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/[0.08] pt-5 text-sm font-medium text-[#B6B0D4]">
                <button
                  type="button"
                  onClick={() => {
                    playTick();
                    onOpenCV();
                  }}
                  className="inline-flex items-center gap-1.5 text-white transition-colors hover:text-[#FB923C] underline-offset-4 hover:underline whitespace-nowrap shrink-0"
                >
                  <FileDown className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
                  <span>View CV / Resume</span>
                </button>
                <a
                  href="https://github.com/PraiseTechzw"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playTick()}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-white underline-offset-4 hover:underline whitespace-nowrap shrink-0"
                >
                  <Github className="h-4 w-4" aria-hidden="true" />
                  <span>GitHub</span>
                </a>
                <a
                  href="https://www.linkedin.com/in/praisemasunga/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playTick()}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-white underline-offset-4 hover:underline whitespace-nowrap shrink-0"
                >
                  <Linkedin className="h-4 w-4" aria-hidden="true" />
                  <span>LinkedIn</span>
                </a>
              </div>
            </div>
          </motion.div>

          {/* Right Signature Editorial Frame */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, delay: 0.08, ease: EASE_OUT }}
            className="lg:col-span-5 flex flex-col"
          >
            <div className="relative flex-1 overflow-hidden rounded-[24px] border border-white/[0.1] bg-[#0B081B] shadow-[0_24px_56px_rgba(3,1,12,0.62)] aspect-[3/4] lg:aspect-auto lg:min-h-[470px]">
              {imgFailed ? (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(60%_60%_at_50%_35%,rgba(109,40,217,0.34),transparent_70%),radial-gradient(50%_50%_at_70%_80%,rgba(234,88,12,0.22),transparent_70%),#0E0A20] p-8 text-center">
                  <span className="font-display text-6xl font-extrabold tracking-tight text-white/90">
                    PM
                  </span>
                  <span className="mt-2 font-mono text-xs uppercase tracking-[0.18em] text-[#FB923C]">
                    PraiseTechzw Studio
                  </span>
                </div>
              ) : (
                <img
                  src={aboutStudioImg}
                  alt="Warm tungsten-lit evening software engineering studio representing Praise Masunga's craft at PraiseTechzw"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover object-center transition-transform duration-700 ease-out hover:scale-[1.03]"
                />
              )}

              {/* Measured bottom contrast scrim */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#080514]/92 via-[#080514]/50 to-transparent"
                aria-hidden="true"
              />

              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex items-end justify-between gap-4">
                <div>
                  <p className="font-display text-base font-bold text-white">
                    Chinhoyi, Zimbabwe
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#C8C2E4] tabular-nums">
                    17.36° S · 30.19° E
                  </p>
                </div>
                {localTime && (
                  <div className="text-right">
                    <p className="font-mono text-sm font-semibold text-[#FDBA74] tabular-nums">
                      {localTime}
                    </p>
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#C8C2E4]">
                      Local CAT
                    </p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>

        {/* ACT II — Open Typographic Proof Ledger */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-7 border-y border-white/[0.08] py-8 sm:py-9">
          {PROOF_LEDGER.map((item) => (
            <div key={item.figure} className="space-y-1.5">
              <p className="font-display text-3xl sm:text-[2.35rem] font-extrabold tracking-[-0.03em] text-white tabular-nums leading-none">
                {item.figure}
              </p>
              <p className="text-xs sm:text-[13px] leading-snug text-[#B6B0D4]">
                {item.caption}
              </p>
            </div>
          ))}
        </div>

        {/* ACT III — Interactive "Why Praise Masunga" Chapter Switcher */}
        <div className="space-y-8">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A78BFA]">
              Engineering Philosophy
            </p>
            <h3
              className="mt-2.5 font-display font-extrabold text-white leading-[1.08] tracking-[-0.025em]"
              style={{ fontSize: 'clamp(1.65rem, 3vw, 2.35rem)' }}
            >
              Why teams and founders build with Praise Masunga.
            </h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Chapter Index */}
            <div
              role="tablist"
              aria-label="Engineering principles"
              className="lg:col-span-5 divide-y divide-white/[0.08] border-y border-white/[0.08]"
            >
              {CHAPTERS.map((chapter) => {
                const isActive = chapter.id === activeChapter.id;
                return (
                  <button
                    key={chapter.id}
                    type="button"
                    role="tab"
                    id={`about-tab-${chapter.id}`}
                    aria-selected={isActive}
                    aria-controls={`about-panel-${chapter.id}`}
                    onMouseEnter={() => {
                      if (!isActive) playHover();
                    }}
                    onClick={() => {
                      playTick();
                      setActiveChapterId(chapter.id);
                    }}
                    className="group relative flex w-full items-center justify-between gap-4 py-4.5 text-left transition-colors focus-visible:outline-offset-[-2px]"
                  >
                    <div className="min-w-0 flex items-baseline gap-3.5">
                      <span
                        className="font-mono text-xs font-semibold tabular-nums transition-colors"
                        style={{ color: isActive ? chapter.accent : 'rgba(182,176,212,0.55)' }}
                      >
                        {chapter.index}.
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`font-display text-base sm:text-[17px] font-bold transition-colors truncate ${
                            isActive ? 'text-white' : 'text-[#C8C2E4] group-hover:text-white'
                          }`}
                        >
                          {chapter.tabTitle}
                        </p>
                        <p className="mt-0.5 text-xs text-[#9E97C2] truncate">
                          {chapter.tabSub}
                        </p>
                      </div>
                    </div>

                    <ArrowRight
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                        isActive
                          ? 'translate-x-0 text-white'
                          : '-translate-x-1 text-white/25 group-hover:translate-x-0 group-hover:text-white/70'
                      }`}
                      style={isActive ? { color: chapter.accent } : undefined}
                      aria-hidden="true"
                    />

                    {isActive && (
                      <motion.span
                        layoutId="about-chapter-underline"
                        transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                        className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[2px]"
                        style={{ backgroundColor: chapter.accent }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Chapter Monograph Plate (single elevation level) */}
            <div className="lg:col-span-7">
              <div className="neu-band-raised relative overflow-hidden rounded-[24px] border border-white/[0.09] p-7 sm:p-9 lg:p-10 min-h-[290px] flex flex-col justify-between">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeChapter.id}
                    role="tabpanel"
                    id={`about-panel-${activeChapter.id}`}
                    aria-labelledby={`about-tab-${activeChapter.id}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: EASE_OUT }}
                    className="flex flex-1 flex-col justify-between gap-7"
                  >
                    <div className="space-y-5">
                      <div className="flex items-start justify-between gap-4">
                        <p className="font-mono text-[11px] font-medium text-[#B6B0D4] tabular-nums">
                          <span>Chapter {activeChapter.index} of 04</span>
                          <span aria-hidden="true" className="mx-2 text-white/25">
                            ·
                          </span>
                          <span style={{ color: activeChapter.accent }}>
                            {activeChapter.tabSub}
                          </span>
                        </p>
                        <ChapterMotif kind={activeChapter.motif} color={activeChapter.accent} />
                      </div>

                      <h4 className="font-display text-2xl sm:text-[1.85rem] font-extrabold text-white leading-[1.14] tracking-[-0.024em] max-w-[26ch]">
                        {activeChapter.headline}
                      </h4>

                      <p className="text-[15px] leading-[1.72] text-[#C8C2E4] max-w-[60ch]">
                        {activeChapter.body}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/[0.08] pt-5 text-xs sm:text-[13px]">
                      <span className="font-mono uppercase tracking-[0.12em] text-[#9E97C2]">
                        {activeChapter.proofLabel}:
                      </span>
                      <span className="font-medium text-white">
                        {activeChapter.proofItems}
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        {/* ACT IV — Ventures & Practice Ledger */}
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FB923C]">
                Ventures &amp; Practice
              </p>
              <h3 className="mt-2 font-display text-2xl sm:text-[1.9rem] font-extrabold text-white tracking-[-0.025em]">
                Where I lead and ship today.
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#B6B0D4]">
              Available for senior engineering roles and select product builds.
            </p>
          </div>

          <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {VENTURES.map((venture) => (
              <a
                key={venture.name}
                href={venture.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playTick()}
                className="group grid grid-cols-1 md:grid-cols-12 items-baseline gap-3 md:gap-6 py-5 sm:py-6 px-2 -mx-2 rounded-xl transition-colors hover:bg-white/[0.025]"
              >
                <div className="md:col-span-3">
                  <p className="font-display text-lg font-bold text-white group-hover:text-[#FDBA74] transition-colors">
                    {venture.name}
                  </p>
                  <p className="text-xs text-[#A78BFA]">{venture.role}</p>
                </div>

                <p className="md:col-span-6 text-sm leading-relaxed text-[#C8C2E4]">
                  {venture.summary}
                </p>

                <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-3 text-xs font-mono text-[#9E97C2] tabular-nums">
                  <span className="whitespace-nowrap">{venture.period}</span>
                  <ArrowUpRight
                    className="h-4 w-4 text-white/40 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FB923C] shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </a>
            ))}
          </div>

          {/* Quiet Direct Sign-Off */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 text-sm text-[#B6B0D4]">
            <span>Want to discuss a build, collaboration, or engineering role?</span>
            <div className="flex flex-wrap items-center gap-5">
              <a
                href={CONTACT_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playTick()}
                className="inline-flex items-center gap-1.5 font-semibold text-emerald-300 hover:text-emerald-200 underline-offset-4 hover:underline whitespace-nowrap shrink-0"
              >
                <SocialIcon platform="whatsapp" className="h-4 w-4 text-emerald-400" />
                <span>{CONTACT_WHATSAPP_DISPLAY}</span>
              </a>
              <a
                href="mailto:praisetechzw@gmail.com"
                onClick={() => playTick()}
                className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-[#FDBA74] underline-offset-4 hover:underline whitespace-nowrap shrink-0"
              >
                <Mail className="h-4 w-4 text-[#FB923C]" aria-hidden="true" />
                <span>praisetechzw@gmail.com</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

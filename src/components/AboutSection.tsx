import React from 'react';
import { motion } from 'framer-motion';
import {
  MapPin,
  FileDown,
  ArrowRight,
  Smartphone,
  Globe,
  ShieldCheck,
  Briefcase,
  Github,
  Linkedin,
} from 'lucide-react';
import aboutCraftImg from '../assets/images/about_3d_craft_1798628107106.jpg';
import { LiquidButton } from './LiquidButton';
import { MagneticWrap } from './MagneticWrap';
import { SocialIcon } from './SocialIcons';
import { CONTACT_WHATSAPP_DISPLAY, CONTACT_WHATSAPP_URL } from '../data/portfolio';
import { playPress, playTick } from '../utils/sound';

interface AboutSectionProps {
  onOpenCV: () => void;
  onStartProject: (reference?: string) => void;
}

const FOCUS_AREAS = [
  {
    title: 'Mobile & Desktop',
    detail: 'Native Android apps, offline-first utilities, and cross-platform builds with Kotlin, Jetpack Compose, and Flutter.',
    Icon: Smartphone,
    accent: 'text-[#A78BFA]',
  },
  {
    title: 'Web Platforms',
    detail: 'Fast, responsive institutional portals, marketplaces, and agency sites built with TypeScript, React, and Next.js.',
    Icon: Globe,
    accent: 'text-[#38BDF8]',
  },
  {
    title: 'Security & Architecture',
    detail: 'End-to-end encrypted P2P systems, resilient local-first storage, Firebase, Supabase, and PostgreSQL backends.',
    Icon: ShieldCheck,
    accent: 'text-[#FB923C]',
  },
];

const VENTURES = [
  { role: 'Founder & CEO', org: 'Campus Market', period: '2025 – Present' },
  { role: 'Founder · Web & Tech', org: 'Appixia Softwares', period: '2025 – Present' },
  { role: 'Lead Software Engineer', org: 'PraiseTechzw', period: 'Chinhoyi, ZW & Remote' },
];

const WHY_PRAISE = [
  {
    label: 'Offline-first reliability',
    detail: 'Apps stay fast and useful even on low-bandwidth or intermittent networks.',
  },
  {
    label: 'End-to-end ownership',
    detail: 'From interface design and mobile code to cloud backends, security, and deployment.',
  },
  {
    label: 'Direct founder communication',
    detail: 'Clear milestones and direct WhatsApp or email updates from brief to launch.',
  },
];

export const AboutSection: React.FC<AboutSectionProps> = ({
  onOpenCV,
  onStartProject,
}) => {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative overflow-hidden bg-[var(--band-bg)] py-14 sm:py-20 text-[var(--band-ink-muted)] scroll-mt-20"
    >
      {/* Subtle section divider hairline */}
      <div
        className="pointer-events-none mx-auto mb-12 sm:mb-16 h-px max-w-[1220px] px-6"
        aria-hidden="true"
      >
        <div className="h-full w-full bg-gradient-to-r from-transparent via-violet-400/28 to-transparent" />
      </div>

      {/* Quiet ambient atmospheric glow */}
      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-[460px] bg-[radial-gradient(45%_60%_at_76%_48%,rgba(109,40,217,0.16),transparent_68%),radial-gradient(40%_55%_at_18%_62%,rgba(234,88,12,0.09),transparent_65%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-[1220px] px-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.18 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="neu-band-raised relative overflow-hidden rounded-[28px] border border-white/[0.1] p-7 sm:p-10 lg:p-12 shadow-[-6px_-6px_20px_rgba(98,78,178,0.16),12px_18px_42px_rgba(4,2,14,0.68),inset_0_1px_0_rgba(255,255,255,0.11)]"
        >
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/45 to-amber-400/35"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left biographical copy */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <p className="type-eyebrow text-[#FB923C]">About Praise Masunga</p>
                <h2
                  id="about-heading"
                  className="mt-2.5 font-display font-extrabold text-white leading-[1.08]"
                  style={{ fontSize: 'clamp(1.65rem, 3vw, 2.35rem)' }}
                >
                  Software Engineer &amp; Product Builder based in Chinhoyi, Zimbabwe.
                </h2>
              </div>

              <div className="space-y-3.5 text-[15px] sm:text-[15.5px] leading-[1.7] text-[#C8C2E4] max-w-[60ch]">
                <p>
                  <strong className="font-semibold text-white">Praise Masunga</strong> (known
                  online as <strong className="font-semibold text-white">PraiseTechzw</strong>)
                  designs and ships reliable mobile apps, encrypted desktop utilities, cultural
                  strategy games, and full-stack web platforms built for real-world constraints.
                </p>
                <p>
                  From offline-first tools like <span className="text-white/95">AirLink</span>,{' '}
                  <span className="text-white/95">WordVerse</span>, and{' '}
                  <span className="text-white/95">ORIA</span> to production web portals for schools,
                  trusts, and growing businesses, the focus stays on fast interfaces, practical
                  architecture, and software that works cleanly on every connection.
                </p>
              </div>

              {/* Why Build With Praise */}
              <div className="space-y-2 pt-0.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A78BFA]">
                  Why build with Praise Masunga
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {WHY_PRAISE.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-white/[0.06] bg-white/[0.025] px-3.5 py-2.5"
                    >
                      <p className="text-xs font-semibold text-white">{item.label}</p>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-[#B6B0D4]">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Ventures & Roles */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                {VENTURES.map((v) => (
                  <div
                    key={v.org}
                    className="neu-band-inset-sm rounded-2xl border border-white/[0.06] px-4 py-3"
                  >
                    <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#FB923C]">
                      <Briefcase className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{v.period}</span>
                    </p>
                    <p className="mt-1 font-display text-sm font-bold text-white truncate">
                      {v.org}
                    </p>
                    <p className="text-[11px] text-[#B6B0D4] truncate">{v.role}</p>
                  </div>
                ))}
              </div>

              {/* Action Row */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <MagneticWrap strength={0.16}>
                  <LiquidButton
                    variant="gold"
                    surface="band"
                    onClick={() => {
                      playPress();
                      onStartProject('About Praise Masunga');
                    }}
                    className="px-6 py-3 text-sm"
                  >
                    <span>Work With Me</span>
                    <ArrowRight className="liquid-accent-icon h-4 w-4" aria-hidden="true" />
                  </LiquidButton>
                </MagneticWrap>

                <a
                  href={CONTACT_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playTick()}
                  aria-label={`Chat with Praise Masunga on WhatsApp (${CONTACT_WHATSAPP_DISPLAY})`}
                  className="neu-band-raised-sm inline-flex items-center gap-2 rounded-full border border-emerald-400/25 px-5 py-3 text-xs font-semibold text-emerald-300 transition-colors hover:border-emerald-400/60 hover:text-emerald-200"
                >
                  <SocialIcon platform="whatsapp" className="h-4 w-4 text-emerald-400" />
                  <span>WhatsApp · {CONTACT_WHATSAPP_DISPLAY}</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    playTick();
                    onOpenCV();
                  }}
                  className="neu-band-raised-sm inline-flex items-center gap-2 rounded-full border border-white/12 px-5 py-3 text-xs font-semibold text-white transition-colors hover:border-violet-400/50 hover:text-[#DDD6FE]"
                >
                  <FileDown className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
                  <span>View CV / Resume</span>
                </button>

                <div className="flex items-center gap-2">
                  <a
                    href="https://github.com/PraiseTechzw"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => playTick()}
                    aria-label="Praise Masunga on GitHub"
                    className="neu-band-raised-sm inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-[#C8C2E4] transition-colors hover:border-white/25 hover:text-white"
                  >
                    <Github className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href="https://www.linkedin.com/in/praisemasunga/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => playTick()}
                    aria-label="Praise Masunga on LinkedIn"
                    className="neu-band-raised-sm inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-[#C8C2E4] transition-colors hover:border-sky-400/45 hover:text-sky-300"
                  >
                    <Linkedin className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            {/* Right visual craft panel */}
            <div className="lg:col-span-5 space-y-4">
              <div className="relative overflow-hidden rounded-[22px] border border-white/[0.1] bg-[#0E0A20]">
                <img
                  src={aboutCraftImg}
                  alt="Abstract 3D layered software architecture crafted by Praise Masunga"
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0E0A20]/95 via-[#0E0A20]/60 to-transparent px-4 py-3.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                    <MapPin className="h-3.5 w-3.5 text-[#FB923C]" aria-hidden="true" />
                    Chinhoyi, Zimbabwe
                  </span>
                  <span className="font-mono text-[11px] text-[#C8C2E4]">Remote worldwide</span>
                </div>
              </div>

              <div className="space-y-2.5">
                {FOCUS_AREAS.map(({ title, detail, Icon, accent }) => (
                  <div
                    key={title}
                    className="neu-band-inset-sm flex items-start gap-3 rounded-2xl border border-white/[0.06] p-3.5"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.05]">
                      <Icon className={`h-4 w-4 ${accent}`} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-white">{title}</h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#B6B0D4]">{detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

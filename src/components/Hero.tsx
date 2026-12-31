import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Github,
  Layers,
  MapPin,
  Sun,
  Moon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MagneticWrap } from './MagneticWrap';
import { LiquidButton } from './LiquidButton';
import { SocialIcon } from './SocialIcons';
import { GitHubActivityCard } from './GitHubActivityCard';
import { Tooltip } from './Tooltip';
import { CONTACT_WHATSAPP_DISPLAY, CONTACT_WHATSAPP_URL } from '../data/portfolio';
import { playPress, playSwitch, playTick } from '../utils/sound';

import heroFullbleedImg from '../assets/images/opt/hero_fullbleed.webp';

interface HeroProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  onStartProject: () => void;
  availabilityText?: string;
  acceptingProjects?: boolean;
}

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

function getWhatsAppPresence(): { label: string; isActiveHours: boolean } {
  try {
    const hourStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Harare',
      hour: '2-digit',
      hour12: false,
    }).format(new Date());
    const hour = Number.parseInt(hourStr, 10);
    if (Number.isFinite(hour) && hour >= 7 && hour < 22) {
      return { label: 'Online', isActiveHours: true };
    }
    return { label: 'Direct', isActiveHours: false };
  } catch {
    return { label: 'Online', isActiveHours: true };
  }
}

export const Hero: React.FC<HeroProps> = ({
  theme,
  onToggleTheme,
  soundOn,
  onToggleSound,
  onStartProject,
  availabilityText = 'Available for roles & product builds',
  acceptingProjects = true,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const waPresence = getWhatsAppPresence();

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-[#F5F4FB] dark:bg-[#120D24] pt-5 pb-16 sm:pt-7 sm:pb-24 lg:pb-28 scroll-mt-20"
    >
      {/* Subtle atmospheric ambient depth blooms behind the 3D artwork */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -right-24 top-8 h-[420px] w-[420px] rounded-full bg-[#F97316]/[0.11] dark:bg-[#F97316]/[0.14] blur-[96px]" />
        <div className="absolute right-[18%] -top-16 h-[380px] w-[380px] rounded-full bg-[#7C3AED]/[0.12] dark:bg-[#7C3AED]/[0.24] blur-[104px]" />
        <div className="absolute -left-20 top-1/3 h-[280px] w-[280px] rounded-full bg-[#5B21B6]/[0.06] dark:bg-[#5B21B6]/[0.16] blur-[90px]" />
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 mx-auto max-w-[1220px] px-6">
        {/* Top Utility Bar */}
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3"
        >
          {/* Left: Polished Availability & Location Rail */}
          <a
            href="#about"
            onClick={() => playTick()}
            className="group inline-flex min-h-[40px] flex-wrap items-center gap-x-2.5 gap-y-1 rounded-full border border-[var(--hairline)] bg-white/80 dark:bg-[#181230]/82 px-3.5 py-1.5 text-[12.5px] font-medium text-[#464264] dark:text-[#C5BFDF] backdrop-blur-md shadow-[0_6px_18px_rgba(20,16,44,0.06),inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[0_8px_22px_rgba(2,1,12,0.48),inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors hover:border-[#6D28D9]/40 dark:hover:border-[#A78BFA]/45"
          >
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <span
                className={`inline-flex h-2 w-2 shrink-0 rounded-full ${
                  acceptingProjects ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                aria-hidden="true"
              />
              <span className="font-semibold text-[#1B143B] dark:text-white">
                {availabilityText}
              </span>
            </span>
            <span
              className="hidden sm:inline-block h-3.5 w-px bg-[var(--hairline)] shrink-0"
              aria-hidden="true"
            />
            <span className="inline-flex items-center gap-1 text-[var(--ink-muted)] group-hover:text-[#5B21B6] dark:group-hover:text-[#C4B5FD] transition-colors whitespace-nowrap">
              <MapPin className="h-3.5 w-3.5 text-[#EA580C] dark:text-[#FB923C] shrink-0" aria-hidden="true" />
              <span className="sm:hidden">Chinhoyi, ZW</span>
              <span className="hidden sm:inline">Chinhoyi, ZW &amp; remote</span>
            </span>
          </a>

          {/* Right: Floating WhatsApp Pulse Badge + Control Dock */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Tooltip
              content={`Chat with Praise Masunga on WhatsApp (${CONTACT_WHATSAPP_DISPLAY})`}
              position="bottom"
            >
              <motion.a
                href={CONTACT_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playTick()}
                aria-label={`WhatsApp ${waPresence.label} — Contact Praise Masunga at ${CONTACT_WHATSAPP_DISPLAY}`}
                animate={{ y: [0, -2, 0] }}
                transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
                whileHover={{ y: -2.5, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="group relative inline-flex h-10 items-center gap-2 rounded-full border border-emerald-500/35 dark:border-emerald-400/35 bg-white/90 dark:bg-[#181230]/90 px-3.5 backdrop-blur-md shadow-[0_8px_22px_rgba(16,185,129,0.14),inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[0_10px_26px_rgba(2,1,12,0.58),0_0_18px_rgba(16,185,129,0.12),inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors hover:border-emerald-500/65 dark:hover:border-emerald-400/70 whitespace-nowrap shrink-0"
              >
                <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                  {waPresence.isActiveHours && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500/65" />
                  )}
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]" />
                </span>

                <SocialIcon
                  platform="whatsapp"
                  className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 transition-transform duration-200 group-hover:scale-110"
                />

                <span className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap">
                  <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                    {waPresence.label}
                  </span>
                  <span className="text-emerald-700/40 dark:text-emerald-300/40" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono font-semibold text-[#181332] dark:text-white tabular-nums tracking-[-0.01em]">
                    {CONTACT_WHATSAPP_DISPLAY}
                  </span>
                </span>
              </motion.a>
            </Tooltip>

            {/* Recessed Tactile Control Dock (Instant Sound & Theme Switches) */}
            <div className="neu-inset-sm inline-flex h-10 items-center gap-2 rounded-full px-2">
            <Tooltip
              content={soundOn ? 'Turn off tactile click sounds' : 'Turn on tactile click sounds'}
              position="bottom"
            >
              <button
                type="button"
                role="switch"
                aria-checked={soundOn}
                aria-label="Tactile UI sounds"
                onClick={() => {
                  const next = !soundOn;
                  if (next) {
                    playSwitch(true, true);
                  } else {
                    playSwitch(false);
                  }
                  onToggleSound();
                }}
                className="inline-flex h-8 items-center gap-2 rounded-full px-2 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap shrink-0"
              >
                {soundOn ? (
                  <Volume2 className="h-3.5 w-3.5 text-[var(--accent-orange)]" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
                )}
                <span className="hidden xs:inline sm:inline">Sound</span>
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-300 ${
                    soundOn
                      ? 'bg-[#EA580C] shadow-[inset_0_1px_2px_rgba(124,45,18,0.4)]'
                      : 'bg-[#CFCBE0] dark:bg-white/15 shadow-[inset_0_1px_3px_rgba(0,0,0,0.22)]'
                  }`}
                >
                  <motion.span
                    layout
                    transition={{ type: 'spring', stiffness: 520, damping: 32 }}
                    className={`h-4 w-4 rounded-full bg-white shadow-[0_1px_4px_rgba(17,13,43,0.3)] ${
                      soundOn ? 'ml-[18px]' : 'ml-[2px]'
                    }`}
                  />
                </span>
              </button>
            </Tooltip>

            <span className="h-4 w-px bg-[var(--hairline)]" aria-hidden="true" />

            <Tooltip
              content={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              position="bottom"
            >
              <button
                type="button"
                role="switch"
                aria-checked={theme === 'dark'}
                aria-label="Dark mode"
                onClick={() => {
                  playSwitch(theme !== 'dark');
                  onToggleTheme();
                }}
                className="inline-flex h-8 items-center gap-2 rounded-full px-2 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap shrink-0"
              >
                {theme === 'dark' ? (
                  <Moon className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
                ) : (
                  <Sun className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                )}
                <span className="sr-only">Dark mode</span>
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-300 ${
                    theme === 'dark'
                      ? 'bg-[#6D28D9] shadow-[inset_0_1px_2px_rgba(20,10,48,0.45)]'
                      : 'bg-[#CFCBE0] shadow-[inset_0_1px_3px_rgba(0,0,0,0.2)]'
                  }`}
                >
                  <motion.span
                    layout
                    transition={{ type: 'spring', stiffness: 520, damping: 32 }}
                    className={`h-4 w-4 rounded-full bg-white shadow-[0_1px_4px_rgba(17,13,43,0.3)] ${
                      theme === 'dark' ? 'ml-[18px]' : 'ml-[2px]'
                    }`}
                  />
                </span>
              </button>
            </Tooltip>
            </div>
          </div>
        </motion.div>

        {/* Balanced 2-Column Hero Grid — full 3D illustration visible & properly scaled */}
        <div className="mt-8 grid grid-cols-1 items-center gap-10 lg:mt-6 lg:grid-cols-[minmax(0,0.96fr)_minmax(0,1.04fr)] lg:gap-6 xl:gap-10">
          {/* Left Typographic Column */}
          <div className="max-w-[560px]">
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.06, ease: EASE_OUT_EXPO }}
              className="font-display font-extrabold text-[#110D2B] dark:text-white leading-[1.01] tracking-[-0.036em]"
              style={{
                fontSize: 'clamp(2.8rem, 5vw, 4.4rem)',
              }}
            >
              Praise Masunga
              <span
                className="mt-3.5 block font-bold leading-[1.18] tracking-[-0.022em]"
                style={{ fontSize: 'clamp(1.42rem, 2.35vw, 2.05rem)' }}
              >
                <span className="text-[#5B21B6] dark:text-[#A78BFA]">Software Engineer</span>
                <span className="text-[#110D2B]/75 dark:text-white/80"> &amp; </span>
                <span className="relative inline-block text-[#EA580C] dark:text-[#FB923C]">
                  Product Builder
                  <svg
                    viewBox="0 0 260 14"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="absolute -bottom-2 left-0 w-full h-3 pointer-events-none"
                    aria-hidden="true"
                  >
                    <motion.path
                      d="M3 10.5C68 3.5 168 1.8 257 7.5"
                      stroke="currentColor"
                      strokeWidth="3.75"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.72, delay: 0.34, ease: EASE_OUT_EXPO }}
                    />
                  </svg>
                </span>
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.14, ease: EASE_OUT_EXPO }}
              className="mt-6 max-w-[43ch] text-[16px] sm:text-[17.5px] leading-[1.68] text-[#353252] dark:text-[#C8C2E4]"
            >
              I design, build, and ship{' '}
              <strong className="font-semibold text-[#110D2B] dark:text-white">
                mobile apps, web platforms, and developer tools
              </strong>{' '}
              that solve everyday problems across Zimbabwe and beyond.
            </motion.p>

            {/* Golden-Ring & Liquid Water-Fill Tactile CTA Row */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.22, ease: EASE_OUT_EXPO }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <MagneticWrap strength={0.2}>
                <LiquidButton
                  variant="gold"
                  surface="auto"
                  onClick={() => {
                    playPress();
                    onStartProject();
                  }}
                  className="px-7 py-3.5 text-sm"
                >
                  <span>Start a Project</span>
                  <ArrowRight
                    className="liquid-accent-icon h-4 w-4 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </LiquidButton>
              </MagneticWrap>

              <MagneticWrap strength={0.16}>
                <LiquidButton
                  href="#projects"
                  variant="violet"
                  surface="auto"
                  onClick={() => playTick()}
                  className="px-6 py-3.5 text-sm"
                >
                  <Layers
                    className="liquid-accent-icon h-4 w-4 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                  <span>View Projects</span>
                </LiquidButton>
              </MagneticWrap>

              <MagneticWrap strength={0.16}>
                <LiquidButton
                  href="https://github.com/PraiseTechzw"
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="violet"
                  surface="auto"
                  onClick={() => playTick()}
                  className="px-5 py-3.5 text-sm"
                >
                  <Github className="h-4 w-4" aria-hidden="true" />
                  <span>GitHub</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 opacity-70 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </LiquidButton>
              </MagneticWrap>
            </motion.div>
          </div>

          {/* Right Column: Complete 3D Workstation Illustration — zero cropping of outer tiles, cubes, headphones, or ribbon */}
          {!imgFailed && (
            <motion.div
              initial={{ opacity: 0, x: 18, y: 8 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.72, delay: 0.12, ease: EASE_OUT_EXPO }}
              className="mx-auto w-full max-w-[560px] lg:max-w-[580px] xl:max-w-[610px] lg:ml-auto lg:mr-0 rounded-[28px] neu-raised p-2 lg:rounded-none lg:bg-transparent lg:shadow-none lg:p-0 dark:lg:rounded-[32px] dark:lg:bg-[#1a1332] dark:lg:p-2 dark:lg:shadow-[-6px_-6px_18px_rgba(96,76,172,0.22),10px_14px_34px_rgba(3,1,12,0.72)]"
            >
              <div className="relative w-full aspect-[1.06/1] overflow-hidden rounded-[22px] lg:rounded-none dark:lg:rounded-[26px] lg:[mask-image:linear-gradient(90deg,transparent_0%,black_18%,black_100%)] lg:[-webkit-mask-image:linear-gradient(90deg,transparent_0%,black_18%,black_100%)] dark:lg:[mask-image:none] dark:lg:[-webkit-mask-image:none]">
                <img
                  src={heroFullbleedImg}
                  alt="3D studio illustration of PraiseTechzw software engineering workstation featuring laptop, code and AI tiles, cloud, mobile, plant, amber cubes, and headphones"
                  fetchPriority="high"
                  decoding="sync"
                  onError={() => setImgFailed(true)}
                  className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 w-[178%] max-w-none h-auto select-none dark:brightness-[0.98]"
                />
              </div>
            </motion.div>
          )}
        </div>

        {/* Interactive Live GitHub Activity Strip */}
        <GitHubActivityCard username="PraiseTechzw" />
      </div>
    </section>
  );
};

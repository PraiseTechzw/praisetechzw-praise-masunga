import React, { useState } from 'react';
import {
  Mail,
  Copy,
  Check,
  ArrowUp,
  ArrowUpRight,
  FileDown,
  MapPin,
  ShieldCheck,
  Cookie,
  MessageSquarePlus,
  Megaphone,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { MagneticWrap } from './MagneticWrap';
import { LiquidButton } from './LiquidButton';
import { SocialIcon } from './SocialIcons';
import { PWAInstallButton } from './PWAInstallButton';
import {
  SOCIAL_LINKS,
  CONTACT_WHATSAPP_DISPLAY,
  CONTACT_WHATSAPP_URL,
} from '../data/portfolio';
import { LEGAL_DOCUMENTS, LegalPageSlug } from '../data/legal';
import { playChime, playPop, playPress, playTick } from '../utils/sound';

const DEFAULT_CONTACT_EMAIL = 'praisetechzw@gmail.com';

interface FooterProps {
  onOpenCV?: () => void;
  onStartProject?: () => void;
  onOpenAdmin?: () => void;
  onOpenChangelog?: () => void;
  onOpenLegal?: (slug: LegalPageSlug) => void;
  onOpenConsent?: () => void;
  onOpenFeedback?: () => void;
  contactEmail?: string;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenCV,
  onStartProject,
  onOpenAdmin,
  onOpenChangelog,
  onOpenLegal,
  onOpenConsent,
  onOpenFeedback,
  contactEmail = DEFAULT_CONTACT_EMAIL,
}) => {
  const [copied, setCopied] = useState<'email' | 'whatsapp' | null>(null);

  const handleCopy = async (value: string, field: 'email' | 'whatsapp') => {
    playChime();
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard may be restricted inside some frames
    }
    setCopied(field);
    window.setTimeout(() => setCopied(null), 2200);
  };

  const scrollToTop = () => {
    playTick();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      id="contact"
      className="relative overflow-hidden bg-[var(--band-bg)] pt-6 pb-28 md:pb-14 sm:pt-8 text-[var(--band-ink-muted)] scroll-mt-20"
    >
      {/* Subtle hairline gradient separator matching the showcase band */}
      <div
        className="pointer-events-none mx-auto mb-10 sm:mb-12 h-px max-w-[1220px] px-6"
        aria-hidden="true"
      >
        <div className="h-full w-full bg-gradient-to-r from-transparent via-violet-400/28 to-transparent" />
      </div>

      {/* Quiet ambient atmospheric glow anchored behind the contact deck */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[360px] bg-[radial-gradient(50%_65%_at_18%_75%,rgba(109,40,217,0.16),transparent_68%),radial-gradient(45%_60%_at_84%_65%,rgba(234,88,12,0.10),transparent_65%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-[1220px] px-6">
        {/* Sculpted Neumorphic Contact Deck */}
        <div className="relative overflow-hidden neu-band-raised rounded-[28px] border border-white/[0.1] p-7 sm:p-10 lg:p-12 backdrop-blur-xl backdrop-saturate-150 shadow-[-6px_-6px_20px_rgba(98,78,178,0.18),12px_18px_42px_rgba(4,2,14,0.72),inset_0_1px_0_rgba(255,255,255,0.12)]">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/45 to-amber-400/35"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            {/* Left Heading Block */}
            <div className="max-w-[500px]">
              <p className="type-eyebrow text-[#FB923C]">
                Get in touch
              </p>
              <h2
                className="mt-2.5 font-display font-extrabold text-white leading-[1.08]"
                style={{ fontSize: 'clamp(1.65rem, 3vw, 2.35rem)' }}
              >
                Let’s build something worth using.
              </h2>
              <p className="mt-3 text-sm sm:text-[15px] leading-[1.65] text-[var(--band-ink-muted)]">
                Open to software engineering roles, mobile apps, and web product builds.
                Message on WhatsApp, reach out by email, or connect on LinkedIn and GitHub below.
              </p>
            </div>

            {/* Right Tactile Action Cluster */}
            <div className="flex flex-col gap-3.5 sm:items-start lg:items-end">
              <div className="flex flex-wrap items-center gap-3">
                {onStartProject && (
                  <MagneticWrap strength={0.18}>
                    <LiquidButton
                      variant="gold"
                      surface="band"
                      onClick={() => {
                        playPress();
                        onStartProject();
                      }}
                      className="px-6 py-3 text-sm"
                    >
                      <span>Start a Project</span>
                      <ArrowUpRight
                        className="liquid-accent-icon h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </LiquidButton>
                  </MagneticWrap>
                )}

                <MagneticWrap strength={0.16}>
                  <LiquidButton
                    href={`mailto:${contactEmail}`}
                    variant={onStartProject ? 'violet' : 'gold'}
                    surface="band"
                    onClick={() => playPress()}
                    className="px-5 py-3 text-sm"
                  >
                    <Mail className="liquid-accent-icon h-4 w-4" aria-hidden="true" />
                    <span>Email Praise</span>
                  </LiquidButton>
                </MagneticWrap>

                <MagneticWrap strength={0.14}>
                  <LiquidButton
                    href="https://www.linkedin.com/in/praisemasunga/"
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="violet"
                    surface="band"
                    onClick={() => playTick()}
                    className="px-5 py-3 text-sm"
                  >
                    <SocialIcon platform="linkedin" className="h-4 w-4" />
                    <span>LinkedIn</span>
                  </LiquidButton>
                </MagneticWrap>
                <MagneticWrap strength={0.14}>
                  <a
                    href={CONTACT_WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => playTick()}
                    aria-label={`Chat with Praise on WhatsApp (${CONTACT_WHATSAPP_DISPLAY})`}
                    className="neu-band-raised-sm inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-5 py-3 text-sm font-semibold text-emerald-200 transition-colors hover:border-emerald-400/70 hover:bg-emerald-500/20 hover:text-white"
                  >
                    <SocialIcon platform="whatsapp" className="h-4 w-4 text-emerald-400" />
                    <span>WhatsApp</span>
                  </a>
                </MagneticWrap>
              </div>

              {/* Recessed Copyable Email & WhatsApp Wells */}
              <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
                <div className="neu-band-inset-sm inline-flex w-full sm:w-auto items-center justify-between gap-3 rounded-full border border-white/[0.06] py-1.5 pl-4 pr-1.5">
                  <span className="font-mono text-xs text-[var(--band-ink)] truncate select-all">
                    {contactEmail}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(contactEmail, 'email')}
                    aria-label={copied === 'email' ? 'Email copied' : 'Copy email address'}
                    className="neu-band-raised-sm inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[11px] font-semibold text-white hover:border-orange-400/40 shrink-0"
                  >
                    {copied === 'email' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        <span className="text-emerald-300">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[var(--band-ink-muted)]" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="neu-band-inset-sm inline-flex w-full sm:w-auto items-center justify-between gap-3 rounded-full border border-emerald-400/15 py-1.5 pl-3.5 pr-1.5">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-emerald-200 truncate select-all">
                    <SocialIcon platform="whatsapp" className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    {CONTACT_WHATSAPP_DISPLAY}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(CONTACT_WHATSAPP_DISPLAY, 'whatsapp')}
                    aria-label={copied === 'whatsapp' ? 'WhatsApp number copied' : 'Copy WhatsApp number'}
                    className="neu-band-raised-sm inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[11px] font-semibold text-white hover:border-emerald-400/45 shrink-0"
                  >
                    {copied === 'whatsapp' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        <span className="text-emerald-300">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[var(--band-ink-muted)]" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Connected Social Profiles Strip */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.07] pt-6">
            <span className="type-eyebrow text-[var(--band-ink-muted)]">
              Find Praise online
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              {SOCIAL_LINKS.map((social) => (
                <a
                  key={social.id}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playTick()}
                  aria-label={`${social.label} (${social.handle})`}
                  className={`neu-band-raised-sm inline-flex items-center gap-2 rounded-full border border-white/10 px-3.5 py-2 text-xs font-semibold text-[var(--band-ink)] ${social.hoverClass}`}
                >
                  <SocialIcon platform={social.id} className="h-3.5 w-3.5 shrink-0" />
                  <span>{social.label}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Clean Lower Utility Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-6 border-t border-white/[0.07] pt-8 md:flex-row">
          {/* Brand Lockup */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollToTop();
            }}
            className="flex items-center gap-3 text-white shrink-0 group"
          >
            <BrandMark size={38} />
            <div className="flex flex-col leading-none">
              <span className="font-display text-[15px] font-extrabold tracking-tight group-hover:text-[#FDBA74] transition-colors">
                PraiseTechzw
              </span>
              <span className="mt-1 text-[11px] font-medium text-[var(--band-ink-muted)]">
                by Praise Masunga
              </span>
            </div>
          </a>

          {/* Primary Footer Navigation */}
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-sans text-[13px] font-semibold"
          >
            {[
              { label: 'Home', href: '#top' },
              { label: 'Projects', href: '#projects' },
              { label: 'Technologies', href: '#technologies' },
              { label: 'About', href: '#about' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => playTick()}
                className="group relative py-1 text-[var(--band-ink-muted)] transition-colors hover:text-white"
              >
                <span>{item.label}</span>
                <span
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 rounded-full bg-[#EA580C] transition-transform duration-250 ease-out group-hover:scale-x-100"
                  aria-hidden="true"
                />
              </a>
            ))}
            {onOpenCV && (
              <button
                type="button"
                onClick={() => {
                  playPop();
                  onOpenCV();
                }}
                className="group relative inline-flex items-center gap-1.5 py-1 text-[var(--band-ink-muted)] transition-colors hover:text-[#FB923C]"
              >
                <FileDown className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5" aria-hidden="true" />
                <span>Download CV</span>
                <span
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 rounded-full bg-[#EA580C] transition-transform duration-250 ease-out group-hover:scale-x-100"
                  aria-hidden="true"
                />
              </button>
            )}
            {onOpenChangelog && (
              <button
                type="button"
                onClick={() => {
                  playTick();
                  onOpenChangelog();
                }}
                className="group relative py-1 text-[var(--band-ink-muted)] transition-colors hover:text-[#34D399]"
              >
                <span>Changelog</span>
                <span
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 rounded-full bg-[#34D399] transition-transform duration-250 ease-out group-hover:scale-x-100"
                  aria-hidden="true"
                />
              </button>
            )}
            {onOpenAdmin && (
              <button
                type="button"
                onClick={() => {
                  playTick();
                  onOpenAdmin();
                }}
                aria-label="Open admin dashboard"
                className="group relative inline-flex items-center gap-1.5 py-1 text-[var(--band-ink-muted)]/80 transition-colors hover:text-[#A78BFA]"
              >
                <ShieldCheck className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110" aria-hidden="true" />
                <span>Admin</span>
                <span
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 rounded-full bg-[#6D28D9] transition-transform duration-250 ease-out group-hover:scale-x-100"
                  aria-hidden="true"
                />
              </button>
            )}
          </nav>

          {/* Location, Copyright & Tactile Back-to-Top */}
          <div className="flex items-center gap-4 text-xs text-[var(--band-ink-muted)] shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
              <span>Chinhoyi, Zimbabwe</span>
            </span>
            <span className="hidden sm:inline text-white/20" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums">© 2026 PraiseTechzw</span>
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              className="neu-band-raised-sm ml-1 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-white hover:border-orange-400/50 hover:text-[#FB923C]"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Legal Policies & Consent Utility Strip */}
        {(onOpenLegal || onOpenConsent) && (
          <div className="mt-6 flex flex-col gap-3 border-t border-white/[0.06] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <nav
              aria-label="Legal policies"
              className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-2 text-[11.5px] text-[var(--band-ink-muted)]/85"
            >
              {LEGAL_DOCUMENTS.map((doc) => (
                <a
                  key={doc.slug}
                  href={`#legal/${doc.slug}`}
                  onClick={(e) => {
                    if (onOpenLegal) {
                      e.preventDefault();
                      playTick();
                      onOpenLegal(doc.slug);
                    }
                  }}
                  className="hover:text-white underline-offset-4 hover:underline transition-colors"
                >
                  {doc.shortTitle}
                </a>
              ))}
            </nav>

            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 shrink-0">
              <PWAInstallButton variant="footer" />
              {onOpenChangelog && (
                <button
                  type="button"
                  onClick={() => {
                    playTick();
                    onOpenChangelog();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-[#C7C2E2] hover:border-emerald-400/50 hover:text-white transition-colors shrink-0"
                >
                  <Megaphone className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Changelog</span>
                </button>
              )}
              {onOpenFeedback && (
                <button
                  type="button"
                  onClick={() => {
                    playTick();
                    onOpenFeedback();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-[#C7C2E2] hover:border-violet-400/50 hover:text-white transition-colors shrink-0"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
                  <span>Feedback</span>
                </button>
              )}
              {onOpenConsent && (
                <button
                  type="button"
                  onClick={() => {
                    playTick();
                    onOpenConsent();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-[#C7C2E2] hover:border-orange-400/45 hover:text-white transition-colors shrink-0"
                >
                  <Cookie className="h-3.5 w-3.5 text-[#FB923C]" aria-hidden="true" />
                  <span>Cookie Preferences</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </footer>
  );
};

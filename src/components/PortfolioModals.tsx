import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Github,
  ExternalLink,
  CheckCircle2,
  Printer,
  Copy,
  Check,
  Lock,
  Info,
  Globe,
  Smartphone,
  Monitor,
  ArrowUpRight,
  ArrowRight,
  Target,
  Layers,
  TrendingUp,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import {
  ProjectItem,
  ResearchNote,
  TIMELINE,
  PROJECTS,
  SOCIAL_LINKS,
} from '../data/portfolio';
import { BrandMark } from './BrandMark';
import { LiquidButton } from './LiquidButton';
import { TechLogo } from './TechLogo';
import { SocialIcon } from './SocialIcons';
import { Tooltip } from './Tooltip';
import { playChime, playClose, playPop, playTick } from '../utils/sound';

const KNOWN_TECH_LOGOS = new Set([
  'Flutter',
  'Kotlin',
  'Android',
  'Jetpack Compose',
  'Room',
  'Cryptography',
  'TypeScript',
  'Python',
  'Firebase',
  'Supabase',
  'PostgreSQL',
  'Docker',
  'React',
  'Next.js',
  'Node.js',
  'Tailwind CSS',
]);

function resolveLogoName(label: string): string | null {
  const lower = label.toLowerCase();
  for (const name of KNOWN_TECH_LOGOS) {
    if (lower.includes(name.toLowerCase())) return name;
  }
  return null;
}

interface DrawerShellProps {
  onClose: () => void;
  title: string;
  subtitle?: string;
  label: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

interface AccordionSectionProps {
  id: string;
  title: string;
  badge?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

const AccordionSection: React.FC<AccordionSectionProps> = ({
  id,
  title,
  badge,
  defaultOpen = false,
  children,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = `${id}-panel`;
  const triggerId = `${id}-trigger`;

  return (
    <div className="rounded-[22px] neu-inset-sm overflow-hidden">
      <button
        id={triggerId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          playTick();
          setOpen((prev) => !prev);
        }}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-primary)] truncate">
            {title}
          </span>
          {badge && (
            <span className="font-mono text-[10px] font-semibold text-[var(--accent-orange)] tabular-nums shrink-0">
              {badge}
            </span>
          )}
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-250 ${
            open ? 'rotate-180 text-[var(--accent-violet)]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            role="region"
            aria-labelledby={triggerId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 0.61, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-[var(--hairline)] px-5 pb-5 pt-4">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/**
 * Responsive Sheet: bottom sheet with drag-to-dismiss Grabber on mobile (<640px),
 * floating right-side glass drawer on desktop (>=640px).
 */
const DrawerShell: React.FC<DrawerShellProps> = ({
  onClose,
  title,
  subtitle,
  label,
  footer,
  children,
}) => {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-[#060312]/58 backdrop-blur-xl backdrop-saturate-150"
    >
      <motion.aside
        initial={isMobile ? { y: '100%' } : { x: '100%' }}
        animate={isMobile ? { y: 0 } : { x: 0 }}
        exit={isMobile ? { y: '100%' } : { x: '100%' }}
        transition={{ type: 'spring', stiffness: 360, damping: 36, mass: 0.9 }}
        drag={isMobile ? 'y' : false}
        dragConstraints={{ top: 0, bottom: 320 }}
        dragElastic={{ top: 0.05, bottom: 0.35 }}
        onDragEnd={(_, info) => {
          if (isMobile && (info.offset.y > 110 || info.velocity.y > 550)) {
            onClose();
          }
        }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90dvh] sm:max-h-none w-full sm:w-full max-w-[560px] sm:max-w-[600px] flex-col overflow-hidden rounded-t-[30px] sm:rounded-[30px] bg-[var(--surface-raised)] text-[var(--ink-primary)] shadow-[0_-20px_60px_rgba(4,2,16,0.5)] sm:shadow-[-24px_0_70px_rgba(4,2,16,0.52)] sm:my-3 sm:mr-3 sm:h-[calc(100%-24px)] border border-white/50 dark:border-white/[0.11]"
      >
        {/* Subtle luminous top-edge rim */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/50 to-amber-400/45 z-30"
          aria-hidden="true"
        />

        {/* Mobile Bottom Sheet Grabber Bar */}
        <div
          className="sm:hidden flex justify-center pt-2.5 pb-1 bg-[var(--surface-raised)]/85 shrink-0 cursor-grab active:cursor-grabbing"
          aria-hidden="true"
        >
          <span className="h-1.5 w-11 rounded-full bg-[#110D2B]/20 dark:bg-white/25" />
        </div>

        {/* Sticky Top Sidebar Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[var(--hairline)] bg-[var(--surface-raised)]/82 px-6 py-3.5 sm:py-4 backdrop-blur-2xl backdrop-saturate-150 shrink-0">
          <div className="min-w-0">
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-[var(--accent-orange)] truncate">
              {subtitle ?? 'Details'}
            </p>
            <h3 className="mt-0.5 font-display text-lg font-extrabold tracking-tight text-[var(--ink-primary)] truncate">
              {title}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-flex rounded-md neu-inset-sm px-2 py-1 font-mono text-[10px] font-medium text-[var(--ink-muted)]">
              ESC
            </span>
            <Tooltip content="Close details panel (Esc)" position="bottom">
              <button
                type="button"
                onClick={() => {
                  playClose();
                  onClose();
                }}
                aria-label="Close drawer"
                className="neu-raised-sm neu-raised-hover inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink-primary)] hover:text-[var(--accent-orange)]"
              >
                <X className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </Tooltip>
          </div>
        </header>

        {/* Scrollable Content Pane */}
        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>

        {/* Sticky Bottom Action Bar */}
        {footer && (
          <footer className="sticky bottom-0 z-20 border-t border-[var(--hairline)] bg-[var(--surface-raised)]/84 px-6 py-4 backdrop-blur-2xl backdrop-saturate-150 shrink-0">
            {footer}
          </footer>
        )}
      </motion.aside>
    </motion.div>
  );
};

interface PortfolioModalsProps {
  selectedProject: ProjectItem | null;
  onCloseProject: () => void;
  selectedNote: ResearchNote | null;
  onCloseNote: () => void;
  cvOpen: boolean;
  onCloseCV: () => void;
}

export const PortfolioModals: React.FC<PortfolioModalsProps> = ({
  selectedProject,
  onCloseProject,
  selectedNote,
  onCloseNote,
  cvOpen,
  onCloseCV,
}) => {
  const [cvCopied, setCvCopied] = useState(false);

  const handleCopyCvSummary = async () => {
    playChime();
    const text =
      'Praise Masunga (PraiseTechzw) — Software Engineer & Product Builder based in Harare, Zimbabwe (Remote). Featured products: AirLink, WordVerse, Tsoro, ORIA — Offline Bible Sanctuary, Campus Market (Founder & CEO), PayYigi, and NeriaAI. Web platforms: Mitchell College, GlobeDk Elite Academy, Welfare Trust of Zimbabwe, Appixia Softwares, and Wils Hotel Supreme Conference Booking Portal. Contact: praisetechzw@gmail.com | linkedin.com/in/praisemasunga | github.com/PraiseTechzw | praisetech.tech';
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard restriction
    }
    setCvCopied(true);
    window.setTimeout(() => setCvCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {/* Project Details Sidebar Drawer */}
      {selectedProject && (
        <DrawerShell
          key="project-drawer"
          onClose={onCloseProject}
          title={selectedProject.name}
          subtitle={`${selectedProject.categoryLabel} · ${selectedProject.status}${
            selectedProject.version ? ` · ${selectedProject.version}` : ''
          }`}
          label={`${selectedProject.name} project details`}
          footer={
            <div className="flex flex-wrap items-center justify-between gap-3">
              {selectedProject.repoPrivate ? (
                <span className="neu-inset-sm inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[var(--ink-muted)]">
                  <Lock className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
                  <span className="truncate max-w-[200px]">
                    {selectedProject.repoLabel ?? 'Private repository'}
                  </span>
                </span>
              ) : selectedProject.repoUrl ? (
                <LiquidButton
                  href={selectedProject.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="violet"
                  surface="auto"
                  onClick={() => playTick()}
                  className="px-4 py-2.5 text-xs"
                >
                  <Github className="h-4 w-4" aria-hidden="true" />
                  <span>{selectedProject.repoLabel ?? 'GitHub'}</span>
                </LiquidButton>
              ) : (
                <span className="text-xs text-[var(--ink-muted)]">
                  {selectedProject.status}
                </span>
              )}

              {selectedProject.liveUrl && (
                <LiquidButton
                  href={selectedProject.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="gold"
                  surface="auto"
                  onClick={() => playTick()}
                  className="px-5 py-2.5 text-xs"
                >
                  <ExternalLink className="liquid-accent-icon h-3.5 w-3.5" aria-hidden="true" />
                  <span>{selectedProject.liveLabel ?? 'Visit Website'}</span>
                </LiquidButton>
              )}
            </div>
          }
        >
          {/* Full-bleed Visual Showcase Header */}
          {selectedProject.coverImage && (
            <div className="relative w-full overflow-hidden bg-[#0E0A20]">
              {selectedProject.group === 'platform' && (
                <div className="flex items-center gap-2 border-b border-white/[0.08] bg-[#0B071C] px-4 py-2.5">
                  <span className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400/75" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/75" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/75" />
                  </span>
                  <div className="ml-2 flex min-w-0 flex-1 items-center gap-1.5 rounded-md bg-white/[0.06] px-2.5 py-1 font-mono text-[10.5px] text-white/75">
                    <Globe className="h-2.5 w-2.5 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span className="truncate">{selectedProject.domain ?? selectedProject.status}</span>
                  </div>
                </div>
              )}

              <div
                className={`relative w-full overflow-hidden ${
                  selectedProject.group === 'platform' ? 'aspect-[16/10]' : 'aspect-[16/9]'
                }`}
              >
                <img
                  src={selectedProject.coverImage}
                  alt={`${selectedProject.name} preview`}
                  loading="eager"
                  decoding="async"
                  className={`h-full w-full object-cover ${
                    selectedProject.group === 'platform' ? 'object-top' : 'object-right'
                  }`}
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[var(--surface-raised)]/40 to-transparent"
                  aria-hidden="true"
                />
              </div>
            </div>
          )}

          {/* Structured Drawer Body */}
          <div className="p-6 sm:p-7 space-y-5">
            {/* Accessible 3-Level Breadcrumbs */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--ink-muted)] overflow-x-auto">
              <button
                type="button"
                onClick={() => {
                  playTick();
                  onCloseProject();
                  window.setTimeout(() => {
                    document
                      .getElementById('projects')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }, 140);
                }}
                className="hover:text-[var(--accent-violet)] transition-colors whitespace-nowrap"
              >
                Projects
              </button>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
              <button
                type="button"
                onClick={() => {
                  playTick();
                  onCloseProject();
                  window.setTimeout(() => {
                    document
                      .getElementById(
                        selectedProject.group === 'platform' ? 'client-builds' : 'projects'
                      )
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }, 140);
                }}
                className="hover:text-[var(--accent-violet)] transition-colors whitespace-nowrap"
              >
                {selectedProject.group === 'platform' ? 'Client Builds' : 'Featured Products'}
              </button>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
              <span
                aria-current="page"
                className="text-[var(--ink-primary)] font-semibold truncate"
              >
                {selectedProject.name}
              </span>
            </nav>

            {/* Title Meta Strip */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {selectedProject.role && (
                  <span className="rounded-full neu-inset-sm px-3 py-1 text-[11px] font-semibold text-[var(--accent-orange)]">
                    {selectedProject.role}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full neu-inset-sm px-3 py-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                  {selectedProject.platforms.includes('android') && (
                    <Smartphone className="h-3 w-3 text-[var(--accent-violet)]" aria-hidden="true" />
                  )}
                  {selectedProject.platforms.includes('web') && (
                    <Globe className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                  )}
                  {selectedProject.platforms.includes('desktop') && (
                    <Monitor className="h-3 w-3 text-sky-500" aria-hidden="true" />
                  )}
                  <span className="capitalize">
                    {selectedProject.platforms.join(' · ')}
                  </span>
                </span>
              </div>

              <p className="text-[15px] leading-[1.68] text-[var(--ink-secondary)]">
                {selectedProject.summary}
              </p>
            </div>

            {/* Client Brief → Solution → Outcome Case Study Block */}
            {(selectedProject.clientGoal || selectedProject.solution || selectedProject.outcome) && (
              <div className="space-y-3">
                {selectedProject.clientGoal && (
                  <div className="neu-raised-sm rounded-[20px] p-4.5 border border-[var(--hairline)]">
                    <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[var(--accent-violet)]">
                      <Target className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>The Goal</span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {selectedProject.clientGoal}
                    </p>
                  </div>
                )}

                {selectedProject.solution && (
                  <div className="neu-raised-sm rounded-[20px] p-4.5 border border-[var(--hairline)]">
                    <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[var(--accent-orange)]">
                      <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>What Was Built</span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                      {selectedProject.solution}
                    </p>
                  </div>
                )}

                {selectedProject.outcome && (
                  <div className="rounded-[20px] border border-emerald-500/25 bg-emerald-500/[0.06] dark:bg-emerald-400/[0.07] p-4.5">
                    <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-emerald-700 dark:text-emerald-300">
                      <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Value Delivered</span>
                    </div>
                    <p className="mt-2 text-sm font-medium leading-relaxed text-[var(--ink-primary)]">
                      {selectedProject.outcome}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Accordion: Key Features & Scope (expanded by default) */}
            <AccordionSection
              id={`features-${selectedProject.id}`}
              title="Key Features & Scope"
              badge={`${selectedProject.highlights.length} items`}
              defaultOpen
            >
              <ul className="space-y-3">
                {selectedProject.highlights.map((line) => (
                  <li
                    key={line}
                    className="flex items-start gap-2.5 text-sm text-[var(--ink-primary)] leading-relaxed"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-orange)]"
                      aria-hidden="true"
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </AccordionSection>

            {/* Accordion: Stack, Deliverables & Notes */}
            <AccordionSection
              id={`tech-${selectedProject.id}`}
              title="Stack & Deliverables"
              badge={`${selectedProject.stack.length} techs`}
              defaultOpen={!selectedProject.clientGoal}
            >
              <div className="space-y-4">
                {selectedProject.deliverables && selectedProject.deliverables.length > 0 && (
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--ink-muted)]">
                      Deliverables
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedProject.deliverables.map((item) => (
                        <span
                          key={item}
                          className="neu-raised-sm rounded-full px-3 py-1 text-xs font-semibold text-[var(--ink-primary)]"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--ink-muted)]">
                    Technologies
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedProject.stack.map((item) => {
                      const logoName = resolveLogoName(item);
                      return (
                        <span
                          key={item}
                          className="neu-raised-sm inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)]"
                        >
                          {logoName && <TechLogo name={logoName} size={15} />}
                          <span>{item}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>

                {selectedProject.note && (
                  <div className="flex items-start gap-3 rounded-2xl border border-[var(--hairline)] bg-[var(--surface-raised)]/70 p-3.5 text-xs sm:text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                    <Info
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-violet)]"
                      aria-hidden="true"
                    />
                    <span>{selectedProject.note}</span>
                  </div>
                )}
              </div>
            </AccordionSection>

            {/* Prospective Client Conversion Prompt */}
            <div className="flex flex-col gap-3 rounded-[22px] border border-[var(--hairline)] bg-gradient-to-br from-[#5B21B6]/[0.07] via-transparent to-[#EA580C]/[0.08] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-display text-sm sm:text-[15px] font-bold text-[var(--ink-primary)]">
                  Want something like this for your brand?
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  Let&apos;s discuss scope, timeline, and a tailored build plan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playPop();
                  onCloseProject();
                  window.setTimeout(() => {
                    document
                      .getElementById('contact')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }, 180);
                }}
                className="neu-raised-sm neu-raised-hover inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-[var(--accent-orange)] hover:text-[var(--accent-violet)]"
              >
                <span>Start a Project</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </DrawerShell>
      )}

      {/* Research Note Sidebar Drawer */}
      {selectedNote && (
        <DrawerShell
          key="note-drawer"
          onClose={onCloseNote}
          title={selectedNote.title}
          subtitle={`${selectedNote.topic} · ${selectedNote.readTime}`}
          label={selectedNote.title}
        >
          <article className="p-6 sm:p-8 space-y-4 text-[15px] leading-relaxed text-[var(--ink-secondary)]">
            {selectedNote.body.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </article>
        </DrawerShell>
      )}

      {/* Printable Interactive CV Sidebar Drawer */}
      {cvOpen && (
        <DrawerShell
          key="cv-drawer"
          onClose={onCloseCV}
          title="Curriculum Vitae"
          subtitle="Praise Masunga · PraiseTechzw"
          label="Praise Masunga curriculum vitae"
          footer={
            <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
              <LiquidButton
                variant="gold"
                surface="auto"
                onClick={() => {
                  playTick();
                  window.print();
                }}
                className="px-5 py-2.5 text-xs"
              >
                <Printer className="liquid-accent-icon h-4 w-4" aria-hidden="true" />
                <span>Print / Save PDF</span>
              </LiquidButton>

              <button
                type="button"
                onClick={handleCopyCvSummary}
                className="neu-raised-sm neu-raised-hover inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)]"
              >
                {cvCopied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                    <span>Summary Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copy Summary</span>
                  </>
                )}
              </button>
            </div>
          }
        >
          <div id="printable-cv" className="p-6 sm:p-8 space-y-6">
            {/* Identity Header */}
            <div className="flex items-center gap-4">
              <BrandMark size={44} />
              <div>
                <h4 className="font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
                  Praise Masunga
                </h4>
                <p className="text-sm font-semibold text-[var(--accent-violet)]">
                  Software Engineer &amp; Product Builder
                </p>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  Harare, Zimbabwe &amp; Remote · praisetechzw@gmail.com
                </p>
              </div>
            </div>

            {/* Profile Summary */}
            <div className="rounded-[22px] neu-inset-sm p-5">
              <h5 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                Profile
              </h5>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                Software engineer and product builder creating mobile apps, encrypted
                desktop tools, cultural games, AI companions, and live web platforms for
                schools, trusts, and businesses in Zimbabwe and beyond.
              </p>
            </div>

            {/* Roles & Leadership */}
            <div>
              <h5 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                Roles &amp; Leadership
              </h5>
              <div className="mt-3 space-y-2.5">
                {TIMELINE.map((m) => (
                  <div
                    key={m.org}
                    className="neu-raised-sm flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--ink-primary)] truncate">
                        {m.role}
                      </p>
                      <p className="text-xs text-[var(--ink-muted)] truncate">
                        {m.org} · {m.location}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] font-medium text-[var(--accent-orange)] shrink-0">
                      {m.highlightMetric}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Featured Products List */}
            <div>
              <h5 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                Featured Products
              </h5>
              <div className="mt-3 space-y-2.5">
                {PROJECTS.filter((p) => p.group === 'product').map((p) => (
                  <div key={p.id} className="rounded-2xl neu-inset-sm p-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-display text-sm font-bold text-[var(--ink-primary)]">
                        {p.name}
                      </p>
                      {p.version && (
                        <span className="font-mono text-[11px] font-medium text-[var(--accent-orange)]">
                          {p.version}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                      {p.subtitle} · {p.stack.join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Websites & Systems */}
            <div>
              <h5 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                Websites &amp; Institutional Systems
              </h5>
              <div className="mt-3 space-y-2">
                {PROJECTS.filter((p) => p.group === 'platform').map((p) => (
                  <a
                    key={p.id}
                    href={p.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="neu-raised-sm neu-raised-hover flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-violet)]"
                  >
                    <span className="truncate">{p.name}</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[var(--ink-muted)] shrink-0">
                      <span>{p.domain}</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </a>
                ))}
              </div>
            </div>

            {/* Connected Profiles */}
            <div className="border-t border-[var(--hairline)] pt-5">
              <h5 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
                Online Profiles
              </h5>
              <div className="mt-3 flex flex-wrap gap-2">
                {SOCIAL_LINKS.map((social) => (
                  <a
                    key={social.id}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`neu-raised-sm neu-raised-hover inline-flex items-center gap-1.5 rounded-full border border-transparent px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] ${social.hoverClass}`}
                  >
                    <SocialIcon platform={social.id} className="h-3.5 w-3.5" />
                    <span>{social.label}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </DrawerShell>
      )}
    </AnimatePresence>
  );
};
